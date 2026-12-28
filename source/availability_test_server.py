"""A local REST + SSE test double. Never contacts or changes the user's database."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse
from threading import Thread, Lock
from queue import Queue, Empty
import json, time, copy
class MockDatabase:
 def __init__(self):
  self.data={};self.clients=[];self.lock=Lock();self.requests=[];self.deny_read=False;self.deny_write=False;self.delay_write=0;self.sequence=0
  outer=self
  class Handler(BaseHTTPRequestHandler):
   protocol_version='HTTP/1.1'
   def log_message(self,*args):pass
   def cors(self):
    self.send_header('Access-Control-Allow-Origin','*');self.send_header('Access-Control-Allow-Methods','GET,PATCH,OPTIONS');self.send_header('Access-Control-Allow-Headers','Content-Type,Accept');self.send_header('Cache-Control','no-store')
   def reply(self,code,data):
    b=json.dumps(data).encode();self.send_response(code);self.cors();self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
   def do_OPTIONS(self):
    self.send_response(204);self.cors();self.send_header('Content-Length','0');self.end_headers()
   def do_GET(self):
    path=urlparse(self.path).path;stream='text/event-stream' in self.headers.get('Accept','')
    with outer.lock:outer.requests.append({'method':'SSE' if stream else 'GET','path':path})
    if outer.deny_read:self.reply(401,{'error':'Permission denied'});return
    if not stream:self.reply(200,outer.snapshot());return
    self.send_response(200);self.cors();self.send_header('Content-Type','text/event-stream');self.send_header('Connection','keep-alive');self.end_headers()
    q=Queue()
    with outer.lock:outer.clients.append(q);initial=copy.deepcopy(outer.data)
    try:
     self.wfile.write(('event: put\ndata: '+json.dumps({'path':'/','data':initial or None})+'\n\n').encode());self.wfile.flush()
     while True:
      try:message=q.get(timeout=5)
      except Empty:message=('keep-alive',None)
      if message is None:break
      event,data=message;self.wfile.write(('event: '+event+'\ndata: '+json.dumps(data)+'\n\n').encode());self.wfile.flush()
    except (BrokenPipeError,ConnectionResetError,OSError):pass
    finally:
     with outer.lock:
      if q in outer.clients:outer.clients.remove(q)
   def do_PATCH(self):
    path=urlparse(self.path).path;payload=json.loads(self.rfile.read(int(self.headers.get('Content-Length',0))))
    with outer.lock:outer.requests.append({'method':'PATCH','path':path,'payload':payload})
    if outer.delay_write:time.sleep(outer.delay_write)
    if outer.deny_write:self.reply(403,{'error':'Permission denied'});return
    suffix=path.removeprefix('/availability/').removesuffix('.json');payload['updatedAt']=int(time.time()*1000)
    value=outer.patch(suffix,payload);self.reply(200,value)
  self.server=ThreadingHTTPServer(('127.0.0.1',0),Handler);self.server.daemon_threads=True;self.url=f'http://127.0.0.1:{self.server.server_port}'
  self.thread=Thread(target=self.server.serve_forever,daemon=True);self.thread.start()
 def snapshot(self):
  with self.lock:return copy.deepcopy(self.data)
 def patch(self,path,value):
  with self.lock:
   n=self.data;parts=path.strip('/').split('/')
   for k in parts[:-1]:n=n.setdefault(k,{})
   record=n.setdefault(parts[-1],{});record.update(value);self.sequence+=1;response=copy.deepcopy(record)
   for q in self.clients:q.put(('patch',{'path':'/'+path.strip('/'),'data':value}))
  return response
 def put(self,path,value):
  with self.lock:
   parts=path.strip('/').split('/') if path.strip('/') else []
   if not parts:self.data=copy.deepcopy(value or {})
   else:
    n=self.data
    for k in parts[:-1]:n=n.setdefault(k,{})
    if value is None:n.pop(parts[-1],None)
    else:n[parts[-1]]=copy.deepcopy(value)
   self.sequence+=1
   for q in self.clients:q.put(('put',{'path':'/'+path.strip('/'),'data':value}))
 def close(self):
  with self.lock:
   for q in self.clients:q.put(None)
  self.server.shutdown();self.server.server_close()
