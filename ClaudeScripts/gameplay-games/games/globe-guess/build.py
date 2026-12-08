import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))


def main():
    src = open(os.path.join(HERE, 'src.js'), encoding='utf-8').read()
    world = json.load(open(os.path.join(HERE, 'world.txt'), encoding='utf-8'))
    mark = "'@@WORLD@@'"
    assert src.count(mark) == 1, 'placeholder missing'
    out = src.replace(mark, json.dumps(world, ensure_ascii=False, separators=(',', ':')))
    dest = os.path.join(HERE, 'globe-guess.js')
    with open(dest, 'w', encoding='utf-8', newline='\n') as f:
        f.write(out)
    print('wrote', dest, round(len(out.encode('utf-8')) / 1024), 'KB')


if __name__ == '__main__':
    sys.exit(main())
