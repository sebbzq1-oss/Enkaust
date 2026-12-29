// Soubory, které po otevření něco spustí, připojí nebo nastaví: program je jen ukáže ve složce, otevřít si je musí člověk sám.
const PRIPONY = 'exe com scr pif bat cmd ps1 ps1xml ps2 psm1 psd1 psc1 vb vbs vbe js jse mjs ws wsf wsh wsc sct hta cpl msc msi msp mst msix msixbundle appx appxbundle appinstaller application appref-ms gadget jar jnlp reg inf ins isp lnk url website scf library-ms search-ms searchconnector-ms settingcontent-ms theme themepack deskthemepack diagcab diagcfg diagpkg xbap chm hlp iso img vhd vhdx udf cab py pyw pyc pyz rb pl sh rdp xll xla xlam xlsm xlsb xltm docm dotm pptm potm ppam ppsm sldm mde ade adp accde accdr iqy oqy rqy dqy slk wll'.split(' ');
const R = new RegExp('\\.(?:' + PRIPONY.map(p => p.replace(/-/g, '\\-')).join('|') + ')$', 'i');
// Windows konec s tečkou nebo mezerou zahodí a za dvojtečkou bývá skrytá část souboru
const spustitelny = c => { const j = String(c || '').replace(/[\\/]+$/, '').split(/[\\/]/).pop().replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069]/g, ''); return R.test(j.replace(/[. ]+$/, '')) || R.test(j.split(':')[0].replace(/[. ]+$/, '')); };
module.exports = { spustitelny };
