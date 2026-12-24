"""Fetch top three dated stories from official AI publisher RSS/Atom feeds, at zero cost."""
import datetime as dt
import email.utils
import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import Request, urlopen
from concurrent.futures import ThreadPoolExecutor

ROOT=Path(__file__).resolve().parent
STATE=ROOT/"ai-news.json"
FEEDS=[
("OpenAI","OpenAI","https://openai.com/news/rss.xml"),
("Google DeepMind","Google","https://deepmind.google/blog/rss.xml"),
("Google AI","Google","https://blog.google/innovation-and-ai/rss/"),
("Hugging Face","Hugging Face","https://huggingface.co/blog/feed.xml"),
("Microsoft Research","Microsoft","https://www.microsoft.com/en-us/research/feed/"),
]
def dtval(s):
 try: v=email.utils.parsedate_to_datetime(s)
 except (ValueError,TypeError,OverflowError):
  try:v=dt.datetime.fromisoformat(str(s).replace('Z','+00:00'))
  except (ValueError,TypeError):return None
 if v.tzinfo is None:v=v.replace(tzinfo=dt.timezone.utc)
 return v.astimezone(dt.timezone.utc)
def localname(tag):return tag.split('}')[-1]
def first(e,names):
 for name in names:
  for a in e:
   if localname(a.tag)==name:
    t=' '.join(a.itertext()).strip()
    if t:return t
 return ''
def safe(u):
 try:return urlparse(u).scheme=='https' and bool(urlparse(u).hostname)
 except ValueError:return False
def fetch(feed):
 label,family,url=feed
 try:
  req=Request(url,headers={'User-Agent':'CINIFXNewsReader/1.0','Accept':'application/rss+xml,application/atom+xml,application/xml,text/xml'})
  with urlopen(req,timeout=15) as res:blob=res.read(4_000_001)
  if len(blob)>4_000_000:raise ValueError('Feed too large')
  root=ET.fromstring(blob)
  out=[]
  for e in (x for x in root.iter() if localname(x.tag) in ('item','entry')):
   title=' '.join(first(e,['title']).split()); date=dtval(first(e,['pubDate','published','date','updated']))
   link=first(e,['link'])
   if not link:
    for a in e:
     if localname(a.tag)=='link' and a.get('rel','alternate')=='alternate':link=a.get('href','');break
   if not title or not date or not safe(link) or date>dt.datetime.now(dt.timezone.utc)+dt.timedelta(days=1):continue
   if len(title.split())>24:title=' '.join(title.split()[:24])+'…'
   if family=='Microsoft' and not re.search(r'\b(ai|artificial intelligence|agent|model|machine learning|llm|neural)\b',title,re.I):continue
   out.append({'title':title,'url':link,'published':date.isoformat(),'source':label,'family':family})
  if not out:raise ValueError('No dated eligible posts')
  return label,out,None
 except Exception as e:return label,[],type(e).__name__
def pick(items):
 seen=set();families=set();top=[]
 for x in sorted(items,key=lambda a:a.get('published',''),reverse=True):
  title=re.sub(r'[^a-z0-9]+',' ',x['title'].lower()).strip()
  if title in seen or x['family'] in families:continue
  seen.add(title);families.add(x['family']);top.append(x)
  if len(top)==3:break
 return top
def main():
 try:old=json.loads(STATE.read_text(encoding='utf-8'))
 except (ValueError,OSError):old={}
 with ThreadPoolExecutor(max_workers=5) as executor:results=list(executor.map(fetch,FEEDS))
 items=[x for _,a,_ in results for x in a]
 failures=[label for label,_,err in results if err]
 if failures:
  items.extend(x for x in old.get('items',[]) if x.get('source') in failures and x.get('family') and safe(x.get('url','')) and dtval(x.get('published','')))
 top=pick(items) if items else old.get('items',[])
 data={'schema':1,'checked_at':dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat(),'stale':bool(failures),'sources_checked':len(FEEDS)-len(failures),'sources_total':len(FEEDS),'sources_unavailable':failures,'items':top}
 STATE.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
 print('Checked',data['sources_checked'],'of',len(FEEDS),'official feeds. Selected',len(top),'dated stories.')
 for x in top:print(x['source'],x['published'],x['title'])
if __name__=='__main__':main()
