using System;
using System.IO;
using System.IO.Pipes;
using System.Text;
using System.Threading;
using System.Security.Principal;
using System.Security.AccessControl;
using System.Web.Script.Serialization;
using D = System.Collections.Generic.Dictionary<string,object>;

class Bridge {
  static readonly UTF8Encoding utf = new UTF8Encoding(false);
  static readonly SecurityIdentifier user = WindowsIdentity.GetCurrent().User;
#if BRIDGE_TEST
  static readonly string pipeName = "CodexTab.Test." + user.Value;
#else
  static readonly string pipeName = "CodexTab.V1." + user.Value;
#endif
  const string extension = "chrome-extension://jdhgdfbhjefoangfiacpcjnnjdipbkgb/";
  static string Json(object value) {return new JavaScriptSerializer().Serialize(value);}
  static D Parse(string line){return new JavaScriptSerializer().Deserialize<D>(line);}
  static object Get(D dict,string field){object val;return dict!=null && dict.TryGetValue(field,out val)?val:null;}
  static byte[] Read(Stream s, int count) {
    if(count<=0||count>950000)throw new IOException();
    byte[] b=new byte[count];int pos=0;
    while(pos<count){int n=s.Read(b,pos,count-pos);if(n==0)throw new EndOfStreamException();pos+=n;}
    return b;
  }
  static string Next(Stream s){return utf.GetString(Read(s,BitConverter.ToInt32(Read(s,4),0)));}
  static void Send(Stream s,string text){
    var bytes=utf.GetBytes(text);
    s.Write(BitConverter.GetBytes(bytes.Length),0,4);s.Write(bytes,0,bytes.Length);s.Flush();
  }
  static readonly AutoResetEvent got=new AutoResetEvent(false);
  static volatile D response;
  static void Native(){
    var acl=new PipeSecurity();
    acl.SetAccessRuleProtection(true,false);
    acl.AddAccessRule(new PipeAccessRule(new SecurityIdentifier(WellKnownSidType.NetworkSid,null),PipeAccessRights.FullControl,AccessControlType.Deny));
    acl.AddAccessRule(new PipeAccessRule(user,PipeAccessRights.FullControl,AccessControlType.Allow));
    var input=Console.OpenStandardInput();var output=Console.OpenStandardOutput();
    using(var server=new NamedPipeServerStream(pipeName,PipeDirection.InOut,1,PipeTransmissionMode.Byte,PipeOptions.Asynchronous,16384,16384,acl)){
      Thread read=new Thread(delegate(){
        try{while(true){response=Parse(Next(input));got.Set();}}
        catch{Environment.Exit(0);}
      });
      read.IsBackground=true;read.Start();
      Send(output,Json(new {ready=true}));
      while(true){
        try{
          server.WaitForConnection();
          var msg=Parse(Next(server));
          string id=Guid.NewGuid().ToString("N");
          msg["id"]=id;
          Send(output,Json(msg));
          while(got.WaitOne(46000)){
            var res=response;
            if((string)Get(res,"id")!=id) continue;
            Send(server,Json(Get(res,"result")));
            server.WaitForPipeDrain();break;
          }
        }catch(IOException){}catch(ArgumentException){}
        finally{if(server.IsConnected)server.Disconnect();}
      }
    }
  }
  static object Call(string tool,D args){
    string text;bool err=false;
    using(var pipe=new NamedPipeClientStream(".",pipeName,PipeDirection.InOut,PipeOptions.Asynchronous,TokenImpersonationLevel.Identification)){
      try{
        pipe.Connect(650);
        Send(pipe,Json(new {tool=tool,args=args}));
        text=Next(pipe);err=Get(Parse(text),"error")!=null;
      }catch(TimeoutException){
        err=tool!="page_status";
        text=Json(new {connected=false,message="Открой нужный сайт в Chrome и нажми «Вкладка для Codex» → «Поделиться страницей». Если доступ уже включён, дождись окончания предыдущего действия."});
      }catch(Exception){text="Соединение с вкладкой закрыто. Результат действия неизвестен. Проверь страницу перед повтором.";err=true;}
    }
    return new {content=new[]{new {type="text",text=text}},isError=err};
  }
  static void Reply(object id,object result){Console.WriteLine(Json(new {jsonrpc="2.0",id=id,result=result}));}
  static void Error(object id,int code,string message){Console.WriteLine(Json(new {jsonrpc="2.0",id=id,error=new {code=code,message=message}}));}
  static void Mcp(){
    Console.InputEncoding=utf;Console.OutputEncoding=utf;
    object schema;
    using(var src=new StreamReader(typeof(Bridge).Assembly.GetManifestResourceStream("tools.json"),utf)){
      schema=new JavaScriptSerializer().DeserializeObject(src.ReadToEnd());
    }
    string line;
    while((line=Console.ReadLine())!=null){
      object id=null;
      try{
        D rpc=Parse(line);id=Get(rpc,"id");if(id==null)continue;
        string method=Get(rpc,"method") as string;D param=Get(rpc,"params") as D;
        switch(method){
          case "initialize":
            var version=Get(param,"protocolVersion") as string;
            if(Array.IndexOf(new[]{"2024-11-05","2025-03-26","2025-06-18","2025-11-25"},version)<0)version="2025-11-25";
            Reply(id,new {protocolVersion=version,capabilities=new{tools=new D()},serverInfo=new{name="chrome_page",version="1.4.0"}});break;
          case "ping": Reply(id,new D());break;
          case "tools/list": Reply(id,new {tools=schema});break;
          case "tools/call":
            string tool=Get(param,"name") as string;
            if(Array.IndexOf(new[]{"page_status","page_read","page_fill","page_click","page_scroll","page_hover","page_focus","page_select","page_press","page_reveal","page_navigate"},tool)<0){Error(id,-32602,"Unknown tool");break;}
            var args=Get(param,"arguments") as D ?? new D();
            if(Json(args).Length>10000){Error(id,-32602,"Arguments too long");break;}
            Reply(id,Call(tool,args));break;
          default:Error(id,-32601,"Unsupported method");break;
        }
      }catch(Exception){Error(id,-32600,"Invalid request");}
    }
  }
  static int Main(string[] argv){
    if(argv.Length==1&&argv[0]=="--mcp"){Mcp();return 0;}
    if(argv.Length<1||argv[0]!=extension)return 2;
    try{Native();return 0;}catch(Exception){return 1;}
  }
}
