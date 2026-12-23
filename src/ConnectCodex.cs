using System;
using System.IO;
using System.Text;
using System.Text.RegularExpressions;
using System.Windows.Forms;
using Microsoft.Win32;

static class ConnectCodex {
    const string Key = @"Software\Google\Chrome\NativeMessagingHosts\local.codex.page_helper";
    const string Title = "Вкладка для Codex 1.3.0";
    static readonly Encoding Utf8 = new UTF8Encoding(false,true);
    static readonly string Root = AppDomain.CurrentDomain.BaseDirectory;
    static readonly string Bridge = Path.Combine(Root,"PageBridge.exe");
    static void Check(bool ok,string message) {
        if(!ok) throw new InvalidOperationException(message);
    }
    static string Block(string nl) {
        string command=Bridge.Replace("\\","\\\\").Replace("\"","\\\"");
        return "[mcp_servers.chrome_page]"+nl+"command = \""+command+"\""+nl+"args = [\"--mcp\"]"+nl;
    }
    static string AddServer(string raw) {
        string nl=raw.Contains("\r\n")?"\r\n":"\n";
        string section=Block(nl);
        // Append only. Never rebuild unrelated TOML tables or copy settings from the source PC.
        if((nl+raw+nl).Contains(nl+section))return raw;
        const string conflict="Проверьте раздел chrome_page в config.toml. Другая запись или нестандартная конфигурация MCP. Настройки не изменены.";
        foreach(string line in raw.Split('\n')) {
            string s=line.TrimStart();
            if(s.StartsWith("#"))continue;
            string normalized=Regex.Replace(s,@"\s","").Replace("\"","").Replace("'","");
            Check(!Regex.IsMatch(normalized,@"^\[*mcp_servers\.chrome_page(?:[.\]=]|$)") &&
                !normalized.StartsWith("mcp_servers=") && !normalized.StartsWith("chrome_page="),conflict);
        }
        return raw+(raw.Length==0?"":raw.EndsWith("\n")?nl:nl+nl)+section;
    }
    static string Configure(string file) {
        bool exists=File.Exists(file);
        string original=exists?File.ReadAllText(file,Utf8):"";
        string updated=AddServer(original);
        if(original==updated)return "";
        Directory.CreateDirectory(Path.GetDirectoryName(file));
        string temp=file+"."+Guid.NewGuid().ToString("N")+".tmp";
        string backup=exists?file+"."+DateTime.Now.ToString("yyyyMMdd-HHmmss-fff")+".bak":"";
        try {
            File.WriteAllText(temp,updated,Utf8);
            if(exists) {
                Check(!File.Exists(backup)&&original==File.ReadAllText(file,Utf8),"Файл изменился. Повторите подключение.");
                File.Replace(temp,file,backup);
            } else File.Move(temp,file);
        } finally { if(File.Exists(temp))File.Delete(temp); }
        return backup;
    }
    static void Test() {
        string dir=Path.Combine(Root,"test-"+Guid.NewGuid().ToString("N"));
        string file=Path.Combine(dir,"config.toml"),bak="";
        try {
            Configure(file);
            Check(File.ReadAllText(file)==Block("\n")&&Configure(file)=="","new or repeat");
            string old="# настройки\r\n[mcp_servers.other]\r\ncommand = 'тестовый путь'";
            File.WriteAllText(file,old,Utf8);
            bak=Configure(file);
            Check(File.ReadAllText(bak)==old&&File.ReadAllText(file)==old+"\r\n\r\n"+Block("\r\n")&&Configure(file)=="","merge");
            foreach(string bad in new[]{"[mcp_servers.chrome_page]","[mcp_servers . 'chrome_page' . env]","mcp_servers = {}","[mcp_servers]\nchrome_page = {}"}) {
                bool blocked=false;
                File.WriteAllText(file,bad,Utf8);
                try{Configure(file);}catch(InvalidOperationException){blocked=true;}
                Check(blocked&&File.ReadAllText(file)==bad,"unsafe write");
            }
        } finally {
            if(File.Exists(bak))File.Delete(bak);
            if(File.Exists(file))File.Delete(file);
            if(Directory.Exists(dir))Directory.Delete(dir);
        }
    }
    [STAThread]
    static int Main(string[] args) {
        try {
            foreach(string file in new[]{"PageBridge.exe","native.json",@"extension\manifest.json",@"extension\page.js",@"extension\worker.js"})
                Check(File.Exists(Path.Combine(Root,file)),"Распакуйте архив целиком. Отсутствует "+file);
            if(args.Length==1&&args[0]=="--test"){Test();return 0;}
            if(args.Length==1&&args[0]=="--example"){
                byte[] sample=Utf8.GetBytes(Block("\n"));
                using(var output=Console.OpenStandardOutput())output.Write(sample,0,sample.Length);
                return 0;
            }
            Check(args.Length==0,"Неизвестный параметр.");
            string host=Path.Combine(Root,"native.json");
            string home=Environment.GetEnvironmentVariable("CODEX_HOME");
            if(String.IsNullOrWhiteSpace(home))home=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),".codex");
            Check(Path.IsPathRooted(home),"Укажите полный путь в CODEX_HOME.");
            string config=Path.Combine(Path.GetFullPath(home),"config.toml");
            string prev=Registry.GetValue(@"HKEY_CURRENT_USER\"+Key,"",null) as string;
            Check(prev==null||String.Equals(prev,host,StringComparison.OrdinalIgnoreCase),
                "Уже зарегистрирован другой мост Chrome. Настройки не изменены.\r\n"+prev);
            if(File.Exists(config))AddServer(File.ReadAllText(config,Utf8));
            if(MessageBox.Show("Подключить chrome_page для всех проектов Codex текущего пользователя и зарегистрировать мост Chrome в HKCU?\r\n\r\n"+Bridge+"\r\n"+config+"\r\n\r\nПосле подключения оставьте папку на месте.",Title,
                MessageBoxButtons.OKCancel,MessageBoxIcon.Question)!=DialogResult.OK)return 0;
            string backup="";
            using(var key=Registry.CurrentUser.CreateSubKey(Key)) {
                Check(Object.Equals(key.GetValue(""),prev),"Регистрация Chrome изменилась. Повторите подключение.");
                key.SetValue("",host,RegistryValueKind.String);
                try{backup=Configure(config);}
                catch{if(prev==null)key.DeleteValue("",false);else key.SetValue("",prev);throw;}
            }
            MessageBox.Show("Мост Chrome и настройки Codex готовы.\r\n\r\nВ chrome://extensions/ включите режим разработчика и загрузите распакованное расширение из папки\r\n"+Path.Combine(Root,"extension")+
                "\r\n\r\nПерезапустите Codex."+(backup==""?"":"\r\nКопия прежних настроек\r\n"+backup),Title);
            return 0;
        } catch(Exception e) {
            if(args.Length==0)MessageBox.Show(e.Message,Title,MessageBoxButtons.OK,MessageBoxIcon.Error);
            else Console.Error.WriteLine(e.Message);
            return 1;
        }
    }
}
