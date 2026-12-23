"""Count only tool response payloads from node tests/dom.cjs --bench."""
import json,sys,tiktoken
sys.stdin.reconfigure(encoding='utf-8-sig')
data=json.load(sys.stdin)
encoder=tiktoken.get_encoding('o200k_base')
for key,value in data.items():
    text=json.dumps(value,ensure_ascii=False,separators=(',',':'))
    print(key,len(value.get('controls',[])),len(value.get('content','')),len(text),len(encoder.encode_ordinary(text)))
