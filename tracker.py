"""Nightfall • local, read-only Steam achievement tracker. Python 3.10+."""
import html, json, re, os, time, threading, sys, webbrowser, hashlib
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.request import urlopen, Request
from urllib.parse import urlsplit, parse_qs

HERE=Path(__file__).resolve().parent
PORT=17946
ORIGIN='http://127.0.0.1:'+str(PORT)
APP=1794680
CACHE=HERE/'.art'
LOCK=threading.Lock()
RECENT={}
def profile_path(value):
    value=value.strip().strip('/')
    if value.startswith(('https://','http://')):
        u=urlsplit(value)
        if u.hostname not in ('steamcommunity.com','www.steamcommunity.com'):raise ValueError('Use a steamcommunity.com profile link.')
        value=u.path.strip('/')
    value=re.sub(r'^(?:www\.)?steamcommunity\.com/','',value)
    value=re.sub(r'^(?:profiles|id)/','',value).split('/')[0]
    if re.fullmatch(r'\d{17}',value):return 'profiles/'+value
    if not re.fullmatch(r'[A-Za-z0-9_-]{1,64}',value):raise ValueError('Use the ID after /id/ in your Steam profile URL, a profile link or a SteamID64. Display names can be shared.')
    return 'id/'+value

def parse_steam(doc):
    for script in re.findall(r'<script\b[^>]*>(.*?)</script>',doc,re.S|re.I):
        if 'queryData' not in script:continue
        try:
            raw=json.loads(script)['renderContext']['queryData']
            data=json.loads(raw) if isinstance(raw,str) else raw
            qs=[q['state']['data'] for q in data['queries'] if isinstance(q.get('state',{}).get('data'),dict)]
        except (KeyError,ValueError,TypeError):continue
        schema=next((x for x in qs if x.get('appid')==APP and isinstance(x.get('groups'),list) and x['groups'] and isinstance(x['groups'][0],dict)),None)
        stats=next((x for x in qs if x.get('appid')==APP and x.get('steamid') and 'achievements' in x),None)
        if not schema or not stats: continue
        sid=str(stats['steamid'])
        p=next((x['public_data'] for x in qs if str(x.get('public_data',{}).get('steamid'))==sid),{})
        progress=stats['achievements']
        if not isinstance(progress,dict) or not re.fullmatch('[0-9]{17}',sid):continue
        groups={};goals=[]
        for group in schema['groups']:
            if group.get('archived') or group.get('developeronly'): continue
            groups[group['id']]=group.get('name') or 'Base Game'
            for a in group.get('achievements',[]):
                if a.get('archived'):continue
                goals.append(dict(id=a['internal_key'],key=a['api_name'],name=a['name'],desc=a.get('description',''),group=group['id'],icon=a.get('icon_achieved','')))
        if not goals:continue
        done={a['id']:progress[str(a['id'])].get('unlock_time') or 1 for a in goals if progress.get(str(a['id']),{}).get('unlocked')}
        return dict(sid=sid,name=p.get('persona_name') or sid,groups=groups,goals=goals,done=done,at=int(time.time()))
    raise ValueError("Steam didn't return public achievements. Check the profile URL and set Game details to Public, or retry later.")

def request_bytes(url,limit,timeout=13):
    req=Request(url,headers={'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) NightfallTracker/1.0','Accept-Language':'en-US,en;q=0.9'})
    with urlopen(req,timeout=timeout) as r:
        if r.status!=200:raise ValueError('Unable to read this profile.')
        return r.read(limit)
def steam(value):
    path=profile_path(value)
    with LOCK:
        old=RECENT.get(path)
        if old and time.time()-old['at']<12:return old
    doc=request_bytes('https://steamcommunity.com/'+path+'/achievements/1794680?l=english',3500000).decode('utf-8','replace')
    obj=parse_steam(doc)
    with LOCK:
        if len(RECENT)>24:RECENT.clear()
        RECENT[path]=obj
    return obj

class Server(ThreadingHTTPServer):
    request_queue_size=64
    daemon_threads=True

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*a):pass
    def send(self,code,body,kind='application/json',cache=False):
        if not isinstance(body,bytes):body=json.dumps(body,ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header('Content-Type',kind)
        self.send_header('Content-Length',str(len(body)))
        self.send_header('Cache-Control','public,max-age=604800' if cache else 'no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('Content-Security-Policy',"default-src 'self'; img-src 'self' data: https://shared.fastly.steamstatic.com https://vampire.survivors.wiki; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'")
        self.end_headers()
        try:self.wfile.write(body)
        except OSError:pass
    def do_GET(self):
        if self.headers.get('Host','').lower() not in (f'127.0.0.1:{PORT}',f'localhost:{PORT}'):return self.send(403,{})
        u=urlsplit(self.path)
        if u.path=='/api/profile':
            if self.headers.get('Sec-Fetch-Site')=='cross-site':return self.send(403,{})
            try:return self.send(200,steam(parse_qs(u.query).get('user',[''])[0]))
            except ValueError as e:return self.send(422,{'error':str(e)})
            except Exception:return self.send(503,{'error':'Steam is unavailable. Check your connection and try again. Saved progress is unchanged.'})
        if u.path=='/api/health':return self.send(200,{'app':'nightfall'})
        if u.path.startswith('/art/'):
            token=u.path.split('/')[-1]
            if token not in ART:return self.send(404,{})
            f=CACHE/(token+'.png')
            try:
                if not f.exists():
                    with SLOTS:
                        if not f.exists():
                            b=request_bytes('https://vampire.survivors.wiki'+ART[token],500000,6)
                            if not b.startswith(b'\x89PNG\r\n\x1a\n'):return self.send(404,{})
                            try:
                                CACHE.mkdir(exist_ok=True)
                                tmp=f.with_suffix('.'+str(threading.get_ident()))
                                tmp.write_bytes(b);tmp.replace(f)
                            except OSError:return self.send(200,b,'image/png',True)
                return self.send(200,f.read_bytes(),'image/png',True)
            except Exception:return self.send(404,{})
        files={'/evolutions.js':('evolutions.js','text/javascript; charset=utf-8'),'/rules.js':('rules.js','text/javascript; charset=utf-8'),'/optimizer.js':('optimizer.js','text/javascript; charset=utf-8'),'/steam.js':('steam.js','text/javascript; charset=utf-8'),'/':('index.html','text/html; charset=utf-8'),'/app.js':('app.js','text/javascript; charset=utf-8'),'/style.css':('style.css','text/css'),'/catalog.json':('catalog.json','application/json'),'/mark.svg':('mark.svg','image/svg+xml'),'/sky.svg':('sky.svg','image/svg+xml'),'/logic.js':('logic.js','text/javascript; charset=utf-8'),'/cinzel.ttf':('cinzel.ttf','font/ttf')}
        if u.path in files:
            file,typ=files[u.path]
            if (HERE/file).is_file():return self.send(200,(HERE/file).read_bytes(),typ)
        return self.send(404,{'error':'Not found'})
if __name__=='__main__':
    ART=json.loads((HERE/'art.json').read_text('utf8'))
    SLOTS=threading.BoundedSemaphore(5)
    try: server=Server(('127.0.0.1',PORT),Handler)
    except OSError:
        try:
            if json.loads(request_bytes(ORIGIN+'/api/health',256,2))['app']=='nightfall':
                if '--quiet' not in sys.argv:webbrowser.open(ORIGIN)
                sys.exit()
        except Exception:pass
        raise
    if '--quiet' not in sys.argv:
        print('Nightfall is running at '+ORIGIN+'. Close this window to stop the server.',flush=True)
        webbrowser.open(ORIGIN)
    try:server.serve_forever()
    except KeyboardInterrupt:pass
    finally:server.server_close()
