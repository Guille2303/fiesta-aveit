/**
 * Fiesta AVEIT: recibe las inscripciones y las guarda en esta hoja de Google.
 * Pegar en Extensiones > Apps Script de la hoja, implementar como "Aplicación web"
 * (Ejecutar como: Yo / Acceso: Cualquier usuario) y copiar la URL en index.html (ENDPOINT).
 */
var HOJA = 'Inscripciones';
var CARPETA_ID = '1hXApqWOczSGfltFgT1J-hlt8-2U-WkVV'; // carpeta principal de Drive
var SUBCARPETA = 'Comprobantes'; // se crea adentro de la principal si no existe
var COLUMNAS = ['Nombre y apellido','Tipo','WhatsApp','Acompaña a','Grupo viajero','Estado del pago','Restricción alimentaria','Entrada','Fecha de inscripción','Comprobante'];

function norm_(t){ return String(t||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,' ').trim(); }
function out_(o){ return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function doPost(e){
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try{
    var d = JSON.parse(e.postData.contents);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sh = ss.getSheetByName(HOJA) || ss.insertSheet(HOJA);
    if(sh.getLastRow() === 0){ sh.appendRow(COLUMNAS); sh.setFrozenRows(1); sh.getRange(1,1,1,COLUMNAS.length).setFontWeight('bold'); }

    // Una sola inscripción por socio: mismo nombre y apellido ya cargado como Socio.
    var filas = sh.getLastRow() > 1 ? sh.getRange(2,1,sh.getLastRow()-1,2).getValues() : [];
    var nuevo = norm_(d.nombre);
    for(var i=0;i<filas.length && !d.modoPrueba;i++){
      if(filas[i][1] === 'Socio' && norm_(filas[i][0]) === nuevo) return out_({ok:false, duplicate:true});
    }

    // Comprobante a Drive
    var link = '';
    if(d.comprobante){
      var principal = DriveApp.getFolderById(CARPETA_ID);
      var sub = principal.getFoldersByName(SUBCARPETA);
      var carpeta = sub.hasNext() ? sub.next() : principal.createFolder(SUBCARPETA);
      var b64 = String(d.comprobante).split(',')[1];
      var blob = Utilities.newBlob(Utilities.base64Decode(b64), 'image/jpeg', 'Comprobante - ' + d.nombre + '.jpg');
      link = carpeta.createFile(blob).getUrl();
    }

    var fecha = Utilities.formatDate(new Date(), 'America/Argentina/Cordoba', 'dd/MM/yyyy HH:mm');
    var rows = [[d.nombre,'Socio','-', '-', "'" + d.grupo, 'Revisar', d.comida, d.entrada, fecha, link || '-']];
    (d.acompanantes || []).forEach(function(g){
      rows.push([g.nombre,'Acompañante', "'" + g.whatsapp, d.nombre, "'" + d.grupo, 'No', g.comida, '-', fecha, '-']);
    });
    sh.getRange(sh.getLastRow()+1, 1, rows.length, COLUMNAS.length).setValues(rows);
    return out_({ok:true});
  }catch(err){
    return out_({ok:false, error:String(err)});
  }finally{
    lock.releaseLock();
  }
}
