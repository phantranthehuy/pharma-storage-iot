"""Compile the exact integrated alarm gate and call branch against simulated time/UART."""
from pathlib import Path
import tempfile,subprocess
root=Path(__file__).resolve().parents[1]
s=(root/'main/main.cpp').read_text()
gate=s[s.index('   if(!alarms){alarmsSince'):s.index('   if(now>=nextLearn)')]
m=(root/'main/modem.cpp').read_text()
notify=m[m.index('static void notifyPhone'):m.index('static esp_err_t tx')]
cpp=r'''
#include <cstdio>
#include <cassert>
#include <cstring>
#include <string>
#include <vector>
#include <cstdint>
const char* PHONE="+00000000000";
bool SMS_ENABLED=false,CALL_ENABLED=true,modemOn=true;
int alertPending=0,sendState=0,callState=0,elapsed=0;
int64_t alarmsSince=0,lastSend=-900000,lastCritical=-900000,highSince=0,pumpFaultSince=0;
void tick(int64_t now,int alarms){
'''+gate+r'''
}
std::vector<std::string> cmds;
bool accepted=true,hang=true;
bool at(const char*c,const char* ="OK",int=0){
 cmds.push_back(c);
 if(!strncmp(c,"ATD",3))return accepted;
 if(!strcmp(c,"ATH"))return hang;
 return true;
}
void delay(int n){elapsed+=n;}
'''+notify+r'''
int main(){
 tick(100,4);tick(5099,4);assert(!alertPending);
 tick(5100,0);tick(6000,4);tick(10999,4);assert(!alertPending);
 tick(11000,4);assert(alertPending==4);alertPending=0;
 tick(910999,4);assert(!alertPending);
 tick(911000,4);assert(alertPending==4);
 tick(911001,0);assert(!alertPending);
 modemOn=false;tick(2000000,4);tick(2006000,4);assert(!alertPending);
 for(int f:{0,1,2,16,32,48})notifyPhone(f);
 assert(cmds.empty());
 notifyPhone(4);assert(cmds.size()==2&&cmds[0]=="ATD+00000000000;"&&cmds[1]=="ATH"&&elapsed==20000);
 cmds.clear();elapsed=0;accepted=false;hang=false;notifyPhone(8);
 assert(callState==-1&&!elapsed&&cmds.size()==3&&cmds.back()=="AT+CHUP");
 cmds.clear();CALL_ENABLED=false;notifyPhone(4);assert(cmds.empty());
 CALL_ENABLED=true;PHONE="not-a-number";notifyPhone(4);assert(cmds.empty());
 alarmsSince=0;lastSend=lastCritical=-900000,highSince=0,pumpFaultSince=0;modemOn=true;
 tick(1,16);tick(5001,16);alertPending=0;tick(5002,20);
 assert(!alertPending);
 tick(10001,20);assert(!alertPending);
 tick(10002,20);assert(alertPending==20);
 puts("HIGH added to existing temperature alarm: waits independent 5000 ms");
 puts("Single alarm delay, clear, 900 s repeat, modem off, flags, 20 s, fallback, disabled, invalid number OK");
}
'''
with tempfile.TemporaryDirectory() as d:
 p=Path(d)/'test.cpp';p.write_text(cpp)
 subprocess.run(['c++','-std=c++17',str(p),'-o',d+'/test'],check=True)
 subprocess.run([d+'/test'],check=True)
