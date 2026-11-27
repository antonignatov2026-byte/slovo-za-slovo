"""Build static noun data from the pinned MIT-licensed Harrix Russian-Nouns list."""
import json
import pathlib
import re
import urllib.request
from collections import Counter

ROOT = pathlib.Path(__file__).resolve().parents[1]
REVISION = '6f0ae9f0619cf0401c6935b7cbba1165bf4c7f19'
URL = f'https://raw.githubusercontent.com/Harrix/Russian-Nouns/{REVISION}/dist/russian_nouns.txt'
raw = urllib.request.urlopen(URL, timeout=30).read().decode('utf-8-sig')
words = {w.strip().lower().replace('ё', 'е') for w in raw.splitlines() if re.fullmatch(r'[а-яё]{2,24}', w.strip())}
words.update('интернет мем подкаст смартфон блог скриншот чат ноутбук планшет'.split())
# Exclude a small set of obscenities from this family game. No external moderation/API calls.
words.difference_update('хуй пизда ебля блядь блядина'.split())
words = sorted(words)
candidates = '''электростанция путешественник кораблестроение велосипедист благотворительность достопримечательность машиностроение противостояние кинематография телепередача преподаватель исследователь строительство холодильник воздухоплавание пароходство словосочетание словотворчество библиотекарь наблюдатель изобретатель первооткрыватель водоснабжение водохранилище радиостанция предприниматель конструктор космонавтика промышленность приключение образование направление кондитерская виноградник телекоммуникация самоуправление работоспособность благополучие распространение одноклассник одноклассница соревнование просвещение взаимопонимание самостоятельность противоположность фотографирование телевизионщик путешествие растениеводство каменоломня кораблекрушение естествознание'''.split()
source = set(words)
bases = []
for word in candidates:
    word = word.replace('ё', 'е')
    if word not in source:
        print('SKIP unknown base:', word)
        continue
    counts = Counter(word)
    solutions = [w for w in words if len(w) < len(word) and not (Counter(w) - counts)]
    if len(word) >= 10 and len(solutions) >= 30:
        bases.append({'word': word, 'solutions': len(solutions)})
assert len(bases) >= 30
assert all(w in source for w in ['кот', 'ток', 'лес', 'стол', 'слово', 'станция', 'кит', 'рост', 'рак', 'река'])
(ROOT / 'dictionary.js').write_text('// Derived noun list: Harrix/Russian-Nouns (MIT), see assets/DICTIONARY-LICENSE.md.\nwindow.NOUN_DATA=' + json.dumps({'revision': REVISION, 'words': ' '.join(words), 'bases': bases}, ensure_ascii=False, separators=(',', ':')) + ';\n')
(ROOT / 'assets/dictionary-info.json').write_text(json.dumps({'source': URL, 'revision': REVISION, 'license': 'MIT', 'count': len(words), 'baseCount': len(bases), 'changes': 'Lowercase nouns, 2–24 Cyrillic letters, ё→е; no hyphens; 9 modern nouns added; 5 obscenities excluded.'}, ensure_ascii=False, indent=2) + '\n')
print('Built', len(words), 'nouns and', len(bases), 'long words')
print('Base solution ranges:', min(b['solutions'] for b in bases), max(b['solutions'] for b in bases))
