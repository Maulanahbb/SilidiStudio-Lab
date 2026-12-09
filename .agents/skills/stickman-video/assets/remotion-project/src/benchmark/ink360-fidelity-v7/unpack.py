from pathlib import Path
import gzip,hashlib,base64,json
here=Path(__file__).resolve().parent
base=here.parent/'ink360-body-v6'
payload=gzip.decompress(base64.b64decode((here/'delta.b64').read_bytes(),validate=True))
assert hashlib.sha256(payload).hexdigest()=='09cf5f5131ecf197b101dde084deba08c0f95bcd4db578191c0f4bf91b212c11'
for name,d in json.loads(payload).items():
 assert name in {'director.ts','core.ts','details.ts','index.tsx','prepare.py','qa.py','README.md'}
 old=(base/name).read_bytes()
 assert hashlib.sha256(old).hexdigest()==d['old'],name+' base mismatch'
 lines=old.decode().splitlines(keepends=True)
 for i,j,content in reversed(d['ops']):
  lines[i:j]=[content]
 new=''.join(lines).encode()
 assert hashlib.sha256(new).hexdigest()==d['new'],name+' target mismatch'
 (here/name).write_bytes(new)
print('ALL_SEVEN_EXACT_V7_SOURCE_HASHES_VERIFIED')
