# Pustí zkoušku na oddělené ploše Windows, takže nemůže vzít popředí hře. Zároveň sleduje, co je vpředu u uživatele.
param([string]$Prikaz,[string]$Vystup,[int]$Vterin=100)
Add-Type @'
using System; using System.Runtime.InteropServices; using System.Text;
public class Plocha {
 [StructLayout(LayoutKind.Sequential,CharSet=CharSet.Unicode)] public struct SI { public int cb; public string r1, desktop, title; public int x,y,xs,ys,xc,yc,fa,flags; public short show, r2; public IntPtr r3,i,o,e; }
 [StructLayout(LayoutKind.Sequential)] public struct PI { public IntPtr p,t; public int pid,tid; }
 [DllImport("user32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern IntPtr CreateDesktopW(string n, IntPtr d, IntPtr m, int f, uint a, IntPtr s);
 [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern bool CreateProcessW(string a, StringBuilder c, IntPtr pa, IntPtr ta, bool inh, uint f, IntPtr env, string dir, ref SI si, out PI pi);
 [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow(); [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
 public static int Pust(string prikaz, string dir) { if (CreateDesktopW(Jm(), IntPtr.Zero, IntPtr.Zero, 0, 0x10000000, IntPtr.Zero) == IntPtr.Zero) throw new Exception("plocha " + Marshal.GetLastWin32Error()); var si = new SI(); si.cb = Marshal.SizeOf(typeof(SI)); si.desktop = "winsta0\\" + Jm(); PI pi; if (!CreateProcessW(null, new StringBuilder(prikaz), IntPtr.Zero, IntPtr.Zero, false, 0x08000000, IntPtr.Zero, dir, ref si, out pi)) throw new Exception("proces " + Marshal.GetLastWin32Error()); return pi.pid; }
 static string Jm() { var j = Environment.GetEnvironmentVariable("PLOCHA_JM"); return string.IsNullOrEmpty(j) ? "EnkaustTest" : j; }
 public static uint Vpredu() { uint q; GetWindowThreadProcessId(GetForegroundWindow(), out q); return q; }
}
'@
$env:ENKAUST_PLOCHA='1'; $env:TICHO='1'; $env:PATH="C:\Enkaust\nastroje\node;$env:PATH"
$pred=[Plocha]::Vpredu(); $jmeno=(Get-Process -Id $pred -EA SilentlyContinue).ProcessName; $id=[Plocha]::Pust("cmd.exe /d /c $Prikaz > $Vystup 2>&1",'C:\Enkaust\testy')
$zmen=0; $kdo=@{}; $t=Get-Date; while((Get-Process -Id $id -EA SilentlyContinue) -and ((Get-Date)-$t).TotalSeconds -lt $Vterin){ $v=[Plocha]::Vpredu(); if($v -ne $pred){$zmen++; $kdo[[string]$v]=1+$kdo[[string]$v]}; Start-Sleep -Milliseconds 100 }
"vpredu na zacatku: $jmeno, jine okno vpredu: $zmen mereni $(($kdo.Keys | %{ "[" + (Get-Process -Id $_ -EA SilentlyContinue).ProcessName + " " + $kdo[$_] + "x]" }) -join " "), trvalo $([int]((Get-Date)-$t).TotalSeconds) s, dobehlo: $(-not (Get-Process -Id $id -EA SilentlyContinue))"
