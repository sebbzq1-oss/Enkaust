// Zařízení počítače: jas obrazovky, zvukový výstup, wifi a bluetooth, tmavý vzhled. Nic z toho nepotřebuje klikat v Nastavení.
using System; using System.Collections.Generic; using System.Linq; using System.Management; using System.Runtime.InteropServices;
static class Zarizeni {
  /* ---------- jas: notebooky přes WMI, stolní monitory přes kabel (DDC/CI) ---------- */
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)] struct Fyz { public IntPtr h; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string popis; }
  delegate bool Pro(IntPtr m, IntPtr dc, IntPtr r, IntPtr d);
  [DllImport("user32.dll")] static extern bool EnumDisplayMonitors(IntPtr dc, IntPtr r, Pro f, IntPtr d);
  [DllImport("dxva2.dll")] static extern bool GetNumberOfPhysicalMonitorsFromHMONITOR(IntPtr m, out uint n);
  [DllImport("dxva2.dll", CharSet = CharSet.Unicode)] static extern bool GetPhysicalMonitorsFromHMONITOR(IntPtr m, uint n, [Out] Fyz[] p);
  [DllImport("dxva2.dll")] static extern bool GetMonitorBrightness(IntPtr h, out uint min, out uint ted, out uint max);
  [DllImport("dxva2.dll")] static extern bool SetMonitorBrightness(IntPtr h, uint v);
  [DllImport("dxva2.dll")] static extern bool DestroyPhysicalMonitor(IntPtr h);
  public static object Jas(Dictionary<string, object> d) {
    int? na = d.ContainsKey("na") ? (int?)Convert.ToInt32(d["na"]) : null; int o = d.ContainsKey("o") ? Convert.ToInt32(d["o"]) : 0; var pred = new List<int>(); var po = new List<int>();
    try { using (var s = new ManagementObjectSearcher("root\\wmi", "SELECT CurrentBrightness FROM WmiMonitorBrightness")) foreach (ManagementObject x in s.Get()) { int t = Convert.ToInt32(x["CurrentBrightness"]), n = Math.Max(0, Math.Min(100, na ?? t + o)); pred.Add(t); po.Add(n); if (n != t) using (var q = new ManagementObjectSearcher("root\\wmi", "SELECT * FROM WmiMonitorBrightnessMethods")) foreach (ManagementObject y in q.Get()) y.InvokeMethod("WmiSetBrightness", new object[] { (uint)1, (byte)n }); } } catch { }
    if (pred.Count == 0) EnumDisplayMonitors(IntPtr.Zero, IntPtr.Zero, (m, a, b, c) => { uint k; if (!GetNumberOfPhysicalMonitorsFromHMONITOR(m, out k) || k == 0) return true; var p = new Fyz[k]; if (!GetPhysicalMonitorsFromHMONITOR(m, k, p)) return true; foreach (var f in p) { uint mi, te, ma; bool ok = false; mi = te = ma = 0; for (int i = 0; i < 3 && !ok; i++) { ok = GetMonitorBrightness(f.h, out mi, out te, out ma); if (!ok) System.Threading.Thread.Sleep(40); } if (ok && ma > mi) { int t = (int)Math.Round(100.0 * (te - mi) / (ma - mi)), n = Math.Max(0, Math.Min(100, na ?? t + o)); pred.Add(t); po.Add(n); if (n != t) SetMonitorBrightness(f.h, (uint)Math.Round(mi + n / 100.0 * (ma - mi))); } DestroyPhysicalMonitor(f.h); } return true; }, IntPtr.Zero);
    return new { pred = pred, po = po };
  }
  /* ---------- zvukový výstup ---------- */
  [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class Vypis { }
  [Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IEnum { int EnumAudioEndpoints(int tok, int stav, out ISada v); int GetDefaultAudioEndpoint(int tok, int role, out IZar v); }
  [Guid("0BD7A1BE-7A1A-44DB-8397-CC5392387B5E"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface ISada { int GetCount(out uint n); int Item(uint i, out IZar v); }
  [Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IZar { int Activate(ref Guid g, int c, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o); int OpenPropertyStore(int m, out IVlast v); int GetId([MarshalAs(UnmanagedType.LPWStr)] out string id); }
  [Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IVlast { int GetCount(out int n); int GetAt(int i, out Klic k); int GetValue(ref Klic k, out Hodn v); }
  [StructLayout(LayoutKind.Sequential, Pack = 4)] struct Klic { public Guid g; public int p; } [StructLayout(LayoutKind.Explicit, Size = 24)] struct Hodn { [FieldOffset(0)] public short vt; [FieldOffset(8)] public IntPtr p; }
  [ComImport, Guid("870AF99C-171D-4F9E-AF0D-E63DF40C2BC9")] class Zasady { }
  [Guid("F8679F50-850A-41CF-9C72-430F290290C8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IZasady { int a(); int b(); int c(); int d(); int e(); int f(); int g(); int h(); int i(); int j(); int SetDefaultEndpoint([MarshalAs(UnmanagedType.LPWStr)] string id, int role); }
  static string Jmeno(IZar z) { IVlast v; z.OpenPropertyStore(0, out v); var k = new Klic { g = new Guid("a45c254e-df1c-4efd-8020-67d146a850e0"), p = 14 }; Hodn h; v.GetValue(ref k, out h); return h.vt == 31 ? Marshal.PtrToStringUni(h.p) : ""; }
  public static object Zvuk(Dictionary<string, object> d) {
    var e = (IEnum)new Vypis(); if (d.ContainsKey("id")) { var z = (IZasady)new Zasady(); for (int r = 0; r < 3; r++) z.SetDefaultEndpoint((string)d["id"], r); }
    ISada s; e.EnumAudioEndpoints(0, 1, out s); uint n; s.GetCount(out n); string vych = ""; IZar v; if (e.GetDefaultAudioEndpoint(0, 1, out v) == 0 && v != null) v.GetId(out vych); var o = new List<object>(); for (uint i = 0; i < n; i++) { IZar x; s.Item(i, out x); string id; x.GetId(out id); o.Add(new { id = id, jm = Jmeno(x), ted = id == vych }); } return o;
  }
  /* ---------- hlasitost jednotlivých programů ---------- */
  [Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface ISprava { int a(IntPtr g, int f, out IntPtr c); int b(IntPtr g, int f, out IntPtr v); int GetSessionEnumerator(out ISezeni v); }
  [Guid("E2F5BB11-0570-40CA-ACDD-3AA01277DEE8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface ISezeni { int GetCount(out int n); int GetSession(int i, out IOvl v); }
  [Guid("bfb7ff88-7239-4fc9-8fa2-07c950be9c6d"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IOvl { int GetState(out int s); int a(out IntPtr x); int b(IntPtr x, IntPtr g); int c(out IntPtr x); int d(IntPtr x, IntPtr g); int e(out Guid g); int f(ref Guid g, IntPtr c); int g(IntPtr n); int h(IntPtr n); int i(out IntPtr s); int GetSessionInstanceIdentifier([MarshalAs(UnmanagedType.LPWStr)] out string s); int GetProcessId(out uint p); int IsSystemSoundsSession(); }
  [Guid("87CE5498-68D6-44E5-9215-6DA47EF883D8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IHlas { int SetMasterVolume(float v, ref Guid g); int GetMasterVolume(out float v); int SetMute([MarshalAs(UnmanagedType.Bool)] bool m, ref Guid g); int GetMute([MarshalAs(UnmanagedType.Bool)] out bool m); }
  [Guid("C02216F6-8C67-4B5B-9D00-D008E73E0064"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IMeric { int GetPeakValue(out float v); }
  public static object Mixer(Dictionary<string, object> d) {
    var zm = new Dictionary<string, Dictionary<string, object>>(); if (d.ContainsKey("zmeny")) foreach (var o in (System.Collections.IEnumerable)d["zmeny"]) { var x = (Dictionary<string, object>)o; zm[(string)x["id"]] = x; }
    var e = (IEnum)new Vypis(); ISada s; e.EnumAudioEndpoints(0, 1, out s); uint n; s.GetCount(out n); var v = new List<object>(); var G = Guid.Empty;
    for (uint i = 0; i < n; i++) try { IZar z; s.Item(i, out z); object o; var g = new Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F"); if (z.Activate(ref g, 23, IntPtr.Zero, out o) != 0) continue; ISezeni en; if (((ISprava)o).GetSessionEnumerator(out en) != 0) continue; int k; en.GetCount(out k);
      for (int j = 0; j < k; j++) try { IOvl c; if (en.GetSession(j, out c) != 0) continue; uint pid; c.GetProcessId(out pid); if (pid == 0) continue; string id; c.GetSessionInstanceIdentifier(out id); int st; c.GetState(out st); if (st == 2) continue; string jm = ""; try { using (var p = System.Diagnostics.Process.GetProcessById((int)pid)) jm = p.ProcessName; } catch { continue; }
          var h = (IHlas)c; Dictionary<string, object> x; if (zm.TryGetValue(id, out x)) { if (x.ContainsKey("na")) h.SetMasterVolume(Math.Max(0f, Math.Min(1f, Convert.ToSingle(x["na"]))), ref G); if (x.ContainsKey("ztlum")) h.SetMute((bool)x["ztlum"], ref G); }
          float hl; bool mu; h.GetMasterVolume(out hl); h.GetMute(out mu); float sp = 0; try { ((IMeric)c).GetPeakValue(out sp); } catch { } v.Add(new { id = id, pid = pid, jm = jm, hlas = Math.Round(hl, 3), ztlumeno = mu, hraje = st == 1, spicka = Math.Round(sp, 5) }); } catch { } } catch { }
    return v;
  }
  /* ---------- wifi a bluetooth ---------- */
  static T Cekej<T>(Windows.Foundation.IAsyncOperation<T> o) { for (int i = 0; i < 600 && o.Status == Windows.Foundation.AsyncStatus.Started; i++) System.Threading.Thread.Sleep(10); return o.GetResults(); }
  public static object Radia(Dictionary<string, object> d) {
    if (Cekej(Windows.Devices.Radios.Radio.RequestAccessAsync()) != Windows.Devices.Radios.RadioAccessStatus.Allowed) return null; var v = Cekej(Windows.Devices.Radios.Radio.GetRadiosAsync()); var o = new List<object>();
    foreach (var r in v) { var druh = r.Kind.ToString().ToLower(); bool zmen = d.ContainsKey("druh") && (string)d["druh"] == druh, ok = true; bool bylo = r.State == Windows.Devices.Radios.RadioState.On; if (zmen) ok = Cekej(r.SetStateAsync((bool)d["zap"] ? Windows.Devices.Radios.RadioState.On : Windows.Devices.Radios.RadioState.Off)) == Windows.Devices.Radios.RadioAccessStatus.Allowed; o.Add(new { druh = druh, jm = r.Name, bylo = bylo, zap = r.State == Windows.Devices.Radios.RadioState.On, ok = ok }); } return o;
  }
  /* ---------- označené soubory v Průzkumníku; víc karet má stejné okno, rozhodne název ---------- */
  static object Vezmi(object o, string n, params object[] a) { return o == null ? null : o.GetType().InvokeMember(n, System.Reflection.BindingFlags.GetProperty | System.Reflection.BindingFlags.InvokeMethod, null, o, a); }
  public static object Vybrane(Dictionary<string, object> d) {
    long h = Convert.ToInt64(d["h"]); string titulek = d.ContainsKey("titulek") ? (string)d["titulek"] : ""; var ws = Vezmi(Activator.CreateInstance(Type.GetTypeFromProgID("Shell.Application")), "Windows"); int n = Convert.ToInt32(Vezmi(ws, "Count")); object nej = null; int body = -1;
    for (int i = 0; i < n; i++) try { var w = Vezmi(ws, "Item", i); if (w == null || Convert.ToInt64(Vezmi(w, "HWND")) != h) continue; var doc = Vezmi(w, "Document"); string slozka = Vezmi(Vezmi(Vezmi(doc, "Folder"), "Self"), "Path") as string, jm = Vezmi(w, "LocationName") as string ?? ""; int b = jm.Length > 0 && titulek.StartsWith(jm) ? 1 + jm.Length : 0; if (b <= body) continue;
        var s = Vezmi(doc, "SelectedItems"); int k = Convert.ToInt32(Vezmi(s, "Count")); var v = new List<string>(); for (int j = 0; j < k && j < 5000; j++) v.Add((string)Vezmi(Vezmi(s, "Item", j), "Path")); body = b; nej = new { slozka = slozka != null && slozka.Length > 2 && slozka[1] == ':' ? slozka : null, soubory = v }; } catch { }
    return nej;
  }
  /* ---------- co právě hraje: hudba a video v jakémkoliv programu ---------- */
  public static object Hraje(Dictionary<string, object> d) {
    var m = Cekej(Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager.RequestAsync()); var s = m.GetCurrentSession(); if (s == null) return null;
    var i = s.GetPlaybackInfo(); var t = s.GetTimelineProperties(); bool hraje = i.PlaybackStatus == Windows.Media.Control.GlobalSystemMediaTransportControlsSessionPlaybackStatus.Playing; double ted = t.Position.TotalSeconds, konec = t.EndTime.TotalSeconds; if (hraje && t.LastUpdatedTime.Year > 2000) ted += (DateTimeOffset.Now - t.LastUpdatedTime).TotalSeconds * (i.PlaybackRate ?? 1); if (konec > 0 && ted > konec) ted = konec;
    bool? ok = null; double na = ted; if (d.ContainsKey("o") || d.ContainsKey("na")) { na = d.ContainsKey("na") ? Convert.ToDouble(d["na"]) : ted + Convert.ToDouble(d["o"]); if (na < 0) na = 0; if (konec > 1 && na > konec - 1) na = konec - 1; ok = i.Controls.IsPlaybackPositionEnabled && Cekej(s.TryChangePlaybackPositionAsync((long)(na * 1e7))); }
    if (d.ContainsKey("rychlost")) ok = i.Controls.IsPlaybackRateEnabled && Cekej(s.TryChangePlaybackRateAsync(Convert.ToDouble(d["rychlost"])));
    if (d.ContainsKey("hraj")) ok = Convert.ToBoolean(d["hraj"]) ? Cekej(s.TryPlayAsync()) : Cekej(s.TryPauseAsync());
    string nazev = "", kdo = ""; try { var p = Cekej(s.TryGetMediaPropertiesAsync()); nazev = p.Title; kdo = p.Artist; } catch { }
    return new { app = s.SourceAppUserModelId, nazev = nazev, kdo = kdo, hraje = hraje, ted = ted, konec = konec, rychlost = i.PlaybackRate ?? 1, ok = ok, na = na, umiSkok = i.Controls.IsPlaybackPositionEnabled };
  }
  /* ---------- tmavý a světlý vzhled Windows ---------- */
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr SendMessageTimeout(IntPtr h, uint m, IntPtr w, string l, uint f, uint t, out IntPtr r);
  public static object Vzhled(Dictionary<string, object> d) {
    const string K = @"HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize"; bool svetly = Convert.ToInt32(Microsoft.Win32.Registry.GetValue(K, "AppsUseLightTheme", 1) ?? 1) == 1; if (d.ContainsKey("tmavy")) { int x = (bool)d["tmavy"] ? 0 : 1; Microsoft.Win32.Registry.SetValue(K, "AppsUseLightTheme", x, Microsoft.Win32.RegistryValueKind.DWord); Microsoft.Win32.Registry.SetValue(K, "SystemUsesLightTheme", x, Microsoft.Win32.RegistryValueKind.DWord); IntPtr r; SendMessageTimeout((IntPtr)0xffff, 0x1A, IntPtr.Zero, "ImmersiveColorSet", 2, 300, out r); } return new { bylTmavy = !svetly };
  }
}
