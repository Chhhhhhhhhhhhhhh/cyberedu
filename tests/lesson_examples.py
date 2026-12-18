"""Execute published course examples and check the results against their inputs."""
import ast
from collections import Counter
from contextlib import closing
from html.parser import HTMLParser
from pathlib import Path
import json
import re
import runpy
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]


class CodeBlocks(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.blocks, self.current = [], None
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        if tag == 'code':
            self.current = [dict(attrs), '']

    def handle_data(self, text):
        if self.current is not None:
            self.current[1] += text

    def handle_endtag(self, tag):
        if tag == 'code' and self.current is not None:
            self.blocks.append(self.current)
            self.current = None


def node_json(program, *args, data=None):
    result = subprocess.run(['node', '-e', program, *args], cwd=ROOT,
                            input=data, capture_output=True, check=True, encoding='utf-8')
    return json.loads(result.stdout)


def load_pack(module, language):
    return node_json("process.stdout.write(JSON.stringify(require(process.argv[1])))",
                     f'./lessons/{module}.{language}.js')


def run_example(code, cwd=ROOT):
    return subprocess.run([sys.executable, '-B', '-c', code], cwd=cwd, capture_output=True,
                          encoding='utf-8', check=True, timeout=5).stdout.strip()


def code_of(lesson, language):
    return next(code for attrs, code in CodeBlocks(lesson['html']).blocks
                if attrs.get('class') == 'language-' + language)


def check_log_report(language):
    lessons = load_pack('programming', language)
    for index in range(1, 6):
        lesson = lessons[f'prog-01-0{index}']
        [(attrs, starter)] = [(attrs, code) for attrs, code in CodeBlocks(lesson['html']).blocks
                             if 'data-expected' in attrs]
        assert run_example(starter) == attrs['data-expected'], (language, index)
        assert len(lesson['checkpoints']) == 2 and lesson['task']['fields']

    # As the learner does, save the fifth lesson's parser without its example calls.
    tree = ast.parse(starter)
    parser = '\n'.join(ast.unparse(node) for node in tree.body
                       if isinstance(node, (ast.ImportFrom, ast.FunctionDef)))
    report = lessons['prog-02-01']
    with TemporaryDirectory(prefix='cyberedu-log-') as directory:
        directory = Path(directory)
        (directory / 'logtool.py').write_text(parser + '\n', encoding='utf-8')
        shutil.copyfile(ROOT / 'training/login-sample.log', directory / 'login-sample.log')
        run_example(code_of(report, 'python'), directory)
        actual = json.loads((directory / 'report.json').read_text(encoding='utf-8'))
        assert actual == json.loads(code_of(report, 'json'))
        assert actual == {'failed_by_ip': {'192.0.2.10': 3, '192.0.2.20': 1}, 'rejected': 2}


def check_sql():
    lab = runpy.run_path(str(ROOT / 'training/sql-filter-lab.py'))
    lab['main']()
    scenarios = [(category, title, grouped) for _, category, title, _, _ in lab['CASES']
                 for grouped in (False, True)]
    modeled = node_json("""
        const { evaluateSQLFilter } = require('./script.js');
        const scenarios = JSON.parse(require('fs').readFileSync(0, 'utf8'));
        process.stdout.write(JSON.stringify(scenarios.map(args => evaluateSQLFilter(...args))));
    """, data=json.dumps(scenarios))
    with closing(lab['make_database']()) as db:
        for model in modeled:
            actual = sorted(row[0] for row in db.execute(model['sql'], model['params']))
            assert actual == sorted(model['results']), model
        for language in ('zh', 'en'):
            lesson = load_pack('websec', language)['web-01-01']
            namespace = {'db': db, 'category': 'network', 'title': "Reader's Guide"}
            exec(code_of(lesson, 'python'), namespace)
            assert sorted(row[0] for row in namespace['rows']) == ['Packet Basics', "Reader's Guide"]


def check_ssh():
    failures, matches = Counter(), []
    for line in (ROOT / 'training/ssh-triage.log').read_text(encoding='utf-8').splitlines():
        event = re.search(r'(Failed|Accepted) password for (?:invalid user )?(\S+) from (\S+) port', line)
        if event:
            outcome, account, address = event.groups()
            if outcome == 'Failed':
                failures[address, account] += 1
            elif failures[address, account]:
                matches.append([address, account, str(failures[address, account])])
    assert len(matches) == 1 and failures.most_common(1)[0][0][0] != matches[0][0]
    for language in ('zh', 'en'):
        lesson = load_pack('dfir', language)['dfir-02-03']
        assert [field['answer'] for field in lesson['task']['fields']] == matches[0]


def main():
    for language in ('zh', 'en'):
        check_log_report(language)
        stack = load_pack('ctf-guide', language)['ctfg-02-01']
        assert run_example(code_of(stack, 'python')) == '7856341200000000\n8'
    check_sql()
    check_ssh()
    print('Bilingual examples, log reports, SQLite parity, SSH exercise, and stack bytes passed')


if __name__ == '__main__':
    main()
