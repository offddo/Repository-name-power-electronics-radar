#!/usr/bin/env python3
"""Engineering-learning GitHub discovery radar. Scores are discovery heuristics, not certifications."""
from __future__ import annotations
import json, math, os, re, time
from datetime import datetime, timedelta, timezone
from pathlib import Path
import requests

ROOT = Path(__file__).resolve().parents[1]
PROJECTS_DIR = ROOT / "data" / "projects"
HISTORY_DIR = PROJECTS_DIR / "history"
LATEST_PATH = PROJECTS_DIR / "latest.json"
API = "https://api.github.com/search/repositories"
UTC = timezone.utc
BEIJING = timezone(timedelta(hours=8))
CATEGORIES = [
 {"id":"power-electronics","name":"电力电子","description":"功率变换、逆变器、器件与电源工程","query":"topic:power-electronics","sort":"stars"},
 {"id":"control","name":"控制理论","description":"自动控制、系统辨识、优化与控制算法","query":"topic:control-systems","sort":"updated"},
 {"id":"embedded","name":"嵌入式","description":"STM32、DSP、RTOS、固件与实时控制","query":"topic:embedded","sort":"stars"},
 {"id":"fpga","name":"FPGA","description":"Verilog、VHDL、数字控制与硬件设计","query":"topic:fpga","sort":"stars"},
 {"id":"simulation","name":"仿真与电路","description":"SPICE、电路仿真、建模和数值工具","query":"topic:simulink","sort":"updated"},
 {"id":"robotics","name":"机器人与运动控制","description":"机器人、ROS、伺服、运动规划与自动化","query":"topic:robotics","sort":"updated"},
 {"id":"scientific-computing","name":"科学计算","description":"数值计算、优化、科学编程与计算工具","query":"topic:scientific-computing","sort":"stars"},
 {"id":"ai-tools","name":"AI 工具","description":"辅助学习、代码阅读与开发自动化工具","query":"topic:llm","sort":"updated"},
]

CURATED_SEEDS = {
 "power-electronics":[
  "Aalto-Electric-Drives/motulator","fl4p/fugu-mppt-firmware","OpenRealTimeSimulation/SolverCodegen",
  "XiangYyang/SOGI-PLL","owntech-foundation/Core","owntech-foundation/three_phase_inverter",
  "owntech-foundation/OWNVERTER","owntech-foundation/micro-inverter","yuguang-power/SmartBMS",
  "Rootthecause/DCDC","sawmacharles/ngspice_augmentation-src","LeVoileuxFaucher/convertisseurs-dc-dc",
  "aly-rakha/modified-luo-converter-ltspice","MouaadO/synchronous-buck-converter","MouaadO/jones-thyristor-chopper",
  "ClemF4/Digitally-Managed-Boost-Converter","PEESEgroup/Unified-Decentralized-Small-Signal-Stability-Criterion-for-Grid-Connected-Converters",
  "GaetanoLongo/PowerElectronics","KSKelvin-Github/Qspice","mohammadrezwankhan/matlab-simulink-energy-lab",
  "dweggg/inverter","Paesee/microgrid"
 ],
 "control":[
  "Aalto-Electric-Drives/motulator","XiangYyang/SOGI-PLL",
  "PEESEgroup/Unified-Decentralized-Small-Signal-Stability-Criterion-for-Grid-Connected-Converters",
  "Paesee/microgrid","DPritykin/Control-Theory-Course","giusalfieri/control-theory-notes",
  "python-control/Slycot"
 ],
 "embedded":[
  "fl4p/fugu-mppt-firmware","owntech-foundation/Core","owntech-foundation/micro-inverter",
  "yuguang-power/SmartBMS","alvaroserdotte/STM32-SERVO-FOC-PMSM-with-Encoder",
  "ClemF4/Digitally-Managed-Boost-Converter"
 ],
 "fpga":[
  "OpenRealTimeSimulation/SolverCodegen","RDSik/FPGA-Awesome-list","open-sdr/openwifi",
  "logisim-evolution/logisim-evolution"
 ],
 "simulation":[
  "sawmacharles/ngspice_augmentation-src","aly-rakha/modified-luo-converter-ltspice",
  "KSKelvin-Github/Qspice","MouaadO/synchronous-buck-converter","MouaadO/jones-thyristor-chopper",
  "efantnu/pwrsys-matlab","PEESEgroup/Unified-Decentralized-Small-Signal-Stability-Criterion-for-Grid-Connected-Converters",
  "mohammadrezwankhan/matlab-simulink-energy-lab"
 ],
 "robotics":[
  "Aalto-Electric-Drives/motulator","Paesee/microgrid","dweggg/inverter",
  "alvaroserdotte/STM32-SERVO-FOC-PMSM-with-Encoder","HorizonRobotics/HoloMotion"
 ],
 "scientific-computing":[
  "Aalto-Electric-Drives/motulator","PEESEgroup/Unified-Decentralized-Small-Signal-Stability-Criterion-for-Grid-Connected-Converters",
  "mohammadrezwankhan/matlab-simulink-energy-lab","numpy/numpy","scipy/scipy","python-control/python-control"
 ],
 "ai-tools":["langchain-ai/langchain","google-gemini/gemini-cli","langflow-ai/langflow"]
}

SESSION=requests.Session()
SESSION.headers.update({"Accept":"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28","User-Agent":"offddo-power-electronics-learning-radar"})
TOKEN=os.getenv("GITHUB_TOKEN") or os.getenv("GH_TOKEN")
if TOKEN: SESSION.headers["Authorization"]="Bearer "+TOKEN

def iso_now():
 return datetime.now(UTC).replace(microsecond=0).isoformat().replace("+00:00","Z")

def load_previous():
 try:
  payload=json.loads(LATEST_PATH.read_text(encoding="utf-8"))
  return payload if isinstance(payload,dict) else {}
 except (OSError,json.JSONDecodeError):
  print("Previous snapshot unavailable; historical growth metrics will be blank.")
  return {}

def quality_score(item, now=None):
 """Explainable discovery score: popularity/activity/metadata/license/forks only."""
 now=now or datetime.now(UTC)
 stars=max(0,int(item.get("stars") or item.get("stargazers_count") or 0))
 forks=max(0,int(item.get("forks") or item.get("forks_count") or 0))
 star_score=min(100,round(math.log10(stars+1)*20))
 age=None
 try:
  dt=datetime.fromisoformat(str(item.get("pushed_at") or "").replace("Z","+00:00"))
  if dt.tzinfo is None: dt=dt.replace(tzinfo=UTC)
  age=max(0,(now-dt.astimezone(UTC)).days)
 except (ValueError,TypeError): pass
 activity=0 if item.get("archived") else (100 if age is not None and age<=30 else 85 if age is not None and age<=90 else 65 if age is not None and age<=180 else 40 if age is not None and age<=365 else 20 if age is not None else 35)
 metadata=min(100,(55 if (item.get("description") or "").strip() else 20)+min(45,len(item.get("topics") or [])*9))
 license_score=100 if item.get("license") else 35
 fork_score=min(100,round(math.log10(forks+1)*25))
 score=round(.35*star_score+.30*activity+.20*metadata+.10*license_score+.05*fork_score)
 return score,{"stars":star_score,"activity":activity,"metadata":metadata,"license":license_score,"forks":fork_score}


CATEGORY_PRIORITY = {
 "power-electronics":100, "control":95, "embedded":85, "fpga":80,
 "simulation":80, "scientific-computing":70, "robotics":65, "ai-tools":35,
}
CATEGORY_TERMS = {
 "power-electronics":["power electronics","power-electronic","power converter","power-electronics","power-converters","dc-dc-converter","dc/dc","ac-dc","inverter","inverters","rectifier","switching power","power supply","pfc","sic mosfet","gan power","power semiconductor","motor drive","power module","solar inverter","photovoltaic inverter","battery charger","powerelectronics"],
 "control":["control system","control systems","control-systems","control theory","control-theory","system identification","system-identification","model predictive control","model-predictive-control","sliding mode","state space","feedback control","automatic control","pid controller","pid","controller design"],
 "embedded":["embedded system","embedded systems","embedded-systems","stm32","esp32","microcontroller","firmware","rtos","arm cortex","dsp","mcu","bare metal","bare-metal"],
 "fpga":["fpga","verilog","vhdl","hdl","vivado","quartus","programmable logic"],
 "simulation":["spice","ltspice","plecs","psim","simulink","circuit simulation","circuit simulator","circuit-simulation","circuit-simulator","ngspice","qspice","xschem"],
 "robotics":["robotics","robot arm","robot","ros","motion planning","motion-control","kinematics","servo motor"],
 "scientific-computing":["scientific computing","scientific-computing","numerical methods","numerical-methods","numerical computation","numpy","scipy","optimization","mathematical modeling","mathematical modelling"],
 "ai-tools":["llm","large language model","ai agent","ai-agent","agentic","machine learning","machine-learning","generative ai"],
}
def category_relevant(record, category_id):
 """High-precision local keyword check to reject GitHub search false positives."""
 topics=[str(topic).lower() for topic in (record.get("topics") or [])]
 blob=" ".join([str(record.get("name","")),str(record.get("description",""))," ".join(topics)]).lower()
 if category_id=="embedded" and "embedded" in topics:
  hardware=["stm32","esp32","microcontroller","firmware","rtos","arm cortex","dsp","mcu","embedded system","bare metal"]
  if not any(term in blob for term in hardware):
   return False
 for term in CATEGORY_TERMS.get(category_id,[]):
  if len(term)<=4:
   if re.search(r"\b"+re.escape(term)+r"\b",blob): return True
  elif term in blob: return True
 return False

def repo_record(item,category,previous,scanned_at):
 full_name=item.get("full_name","")
 old=previous.get(full_name.lower(),{})
 stars=int(item.get("stargazers_count") or 0)
 lic=item.get("license") or {}
 record={"id":full_name.lower(),"full_name":full_name,"name":item.get("name",""),"owner":(item.get("owner") or {}).get("login",""),"html_url":item.get("html_url",""),"description":item.get("description") or "",
 "category_id":category["id"],"category_name":category["name"],"category_priority":CATEGORY_PRIORITY.get(category["id"],0),"language":item.get("language"),"topics":item.get("topics") or [],
 "stars":stars,"forks":int(item.get("forks_count") or 0),"open_issues":int(item.get("open_issues_count") or 0),"watchers":int(item.get("watchers_count") or 0),
 "license":lic.get("spdx_id") or lic.get("name") or "","created_at":item.get("created_at"),"updated_at":item.get("updated_at"),"pushed_at":item.get("pushed_at"),
 "default_branch":item.get("default_branch"),"archived":bool(item.get("archived")),"disabled":bool(item.get("disabled")),
 "first_seen_at":old.get("first_seen_at") or scanned_at,"last_seen_at":scanned_at,"previous_stars":old.get("stars"),
 "stars_gained_since_last_scan":max(0,stars-int(old["stars"])) if old.get("stars") is not None else None}
 score,factors=quality_score(record)
 record["discovery_score"]=score
 record["discovery_score_factors"]=factors
 return record

def merge_record(records, record):
 """Merge duplicate search hits without losing category membership or priority."""
 key = record["full_name"].lower()
 existing = records.get(key)
 if existing is None:
  record["also_in_categories"] = sorted(set(record.get("also_in_categories", [])))
  records[key] = record
  return
 categories = set(existing.get("also_in_categories", []))
 categories.update(existing.get("also_in_categories", []))
 categories.update(record.get("also_in_categories", []))
 categories.update(filter(None, [existing.get("category_id"), record.get("category_id")]))
 rank = (record.get("category_priority", 0), record.get("discovery_score", 0))
 old_rank = (existing.get("category_priority", 0), existing.get("discovery_score", 0))
 if rank > old_rank:
  existing.update(record)
 existing["also_in_categories"] = sorted(categories)
 if record.get("curated_seed"):
  existing["curated_seed"] = True
  existing["curated_seed_reason"] = record.get("curated_seed_reason", "")

def search_category(category,previous,scanned_at):
 query=f"({category['query']}) stars:>=10 fork:false archived:false"
 params={"q":query,"sort":category.get("sort","updated"),"order":"desc","per_page":30,"page":1}
 for attempt in range(3):
  try:
   response=SESSION.get(API,params=params,timeout=30)
   if response.status_code in (403,429) or response.status_code>=500:
    if attempt<2:
     delay=min(60,int(response.headers.get("Retry-After",8*(attempt+1))))
     print(f"GitHub API temporary/rate-limit {response.status_code}; retrying after {delay}s")
     time.sleep(delay); continue
   response.raise_for_status()
   payload=response.json()
   records=[repo_record(x,category,previous,scanned_at) for x in payload.get("items",[]) if x.get("full_name") and not x.get("archived") and not x.get("disabled")]
   records=[record for record in records if category_relevant(record,category["id"]) ]
   return records,int(payload.get("total_count") or 0)
  except requests.RequestException as exc:
   if attempt<2:
    delay=4*(attempt+1); print(f"GitHub API request failed; retry after {delay}s: {exc}"); time.sleep(delay)
   else: raise
 raise RuntimeError(f"Search failed for category {category['id']}")


def collect_curated_seeds(previous, scanned_at, seed_map=None):
 """Refresh a small hand-curated set via GitHub core API; missing/archived repos are skipped."""
 seed_map = seed_map or CURATED_SEEDS
 categories = {category["id"]:category for category in CATEGORIES}
 collected = {}
 for category_id, names in seed_map.items():
  category = categories.get(category_id)
  if not category: continue
  for full_name in names:
   try:
    response = SESSION.get(f"https://api.github.com/repos/{full_name}",timeout=20)
    if response.status_code == 404:
     print("Curated seed not found:",full_name); continue
    response.raise_for_status()
    item = response.json()
    if item.get("archived") or item.get("disabled"): continue
    record = repo_record(item,category,previous,scanned_at)
    record["curated_seed"] = True
    record["curated_seed_reason"] = "人工精选候选；仍需自行检查源码、License、测试和复现情况"
    merge_record(collected,record)
   except requests.RequestException as exc:
    print("Curated seed fetch skipped:",full_name,repr(exc))
   time.sleep(0.25)
 return collected

def atomic_write(path,content):
 path.parent.mkdir(parents=True,exist_ok=True)
 tmp=path.with_suffix(path.suffix+".tmp")
 tmp.write_text(content,encoding="utf-8")
 tmp.replace(path)

def main():
 scanned_at=iso_now()
 date_key=datetime.now(BEIJING).date().isoformat()
 previous_data=load_previous()
 previous={x.get("full_name","").lower():x for x in previous_data.get("repositories",[]) if x.get("full_name")}
 all_repositories={}
 category_stats=[]
 for index,category in enumerate(CATEGORIES):
  if index: time.sleep(7)
  records,total=search_category(category,previous,scanned_at)
  for record in records:
   merge_record(all_repositories,record)
  category_stats.append({"id":category["id"],"name":category["name"],"candidate_count":len(records),"github_total_count":total})
  print(f"{category['name']}: {len(records)} filtered records (GitHub reports {total})")
 curated=collect_curated_seeds(previous,scanned_at)
 for key,record in curated.items():
  merge_record(all_repositories,record)
 for stats in category_stats:
  stats["curated_seed_count"]=sum(1 for record in curated.values() if record.get("category_id")==stats["id"] or stats["id"] in record.get("also_in_categories",[]))
 if not all_repositories:
  raise RuntimeError("No repositories from search or curated seeds; refusing to replace the existing snapshot.")
 repositories=sorted(all_repositories.values(),key=lambda x:(x.get("category_priority",0),x.get("discovery_score",0),x.get("stars",0),x.get("pushed_at") or ""),reverse=True)
 payload={"schema_version":"2.1","radar_type":"github-open-source-projects-learning","scanned_at":scanned_at,"report_date":date_key,
 "category_count":len(CATEGORIES),"repository_count":len(repositories),"categories":CATEGORIES,"category_stats":category_stats,"repositories":repositories,
 "data_notes":["候选项目来自GitHub主题搜索与人工精选种子；分类可能交叉，搜索结果非全量索引。","人工精选仓库是学习候选入口，不是质量认证；仍需查看源码、License、测试、维护情况与复现性。","发现分基于Star、近期推送、描述/Topic、License和Fork等元数据，不代表代码质量、安全性或学习适配认证。","Star增量是两次成功采集间差值；首次发现项目没有历史增量。","长期未更新的项目可能仍有学习价值，活跃度仅作为筛选信号。"]}
 serialized=json.dumps(payload,ensure_ascii=False,indent=2)+"\n"
 atomic_write(LATEST_PATH,serialized)
 atomic_write(HISTORY_DIR/f"{date_key}.json",serialized)
 print(f"Saved {len(repositories)} unique repositories to {LATEST_PATH}")

if __name__=="__main__":
 main()
