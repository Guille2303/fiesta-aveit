/**
 * Fiesta AVEIT: recibe las inscripciones y las guarda en esta hoja de Google.
 *
 * Instalación: pegar en Extensiones > Apps Script de la hoja, implementar como
 * "Aplicación web" (Ejecutar como: Yo / Acceso: Cualquier usuario) y copiar la URL
 * que termina en /exec en js/app.js (ENDPOINT).
 * Al cambiar este archivo hay que crear una Nueva versión de la implementación.
 */
var HOJA = 'Inscripciones';
var CARPETA_ID = '1hXApqWOczSGfltFgT1J-hlt8-2U-WkVV'; // carpeta principal de Drive
var SUBCARPETA = 'Comprobantes'; // se crea adentro de la principal si no existe
var COLUMNAS = ['Nombre y apellido','Tipo','WhatsApp','Acompaña a','Grupo viajero','Estado del pago','Restricción alimentaria','Entrada','Fecha de inscripción','Comprobante','Modalidad de pago','Monto pagado','Deuda','Forma de pago'];

var ENTRADAS = ['Desde el inicio','Desde las 00:00'];
var COMIDAS = ['Sin restricciones','Vegetariano/a','Vegano/a','Celíaco/a'];
var FORMAS = ['Transferencia','Sede'];
var MAX_ACOMPANANTES = 1; // un solo acompañante por socio
var HORA_ENTRADA = '21h'; // horario de entrada que se guarda por defecto
var HORA_ENTRADA_00 = '00h'; // para quien elige el plan que entra después de las 00
function horaEntrada_(plan){ return plan === 'Desde las 00:00' ? HORA_ENTRADA_00 : HORA_ENTRADA; }
// Total de la entrada y monto que se paga hoy (primera cuota) según la modalidad.
var PLANES = { 'Pago único': {total: 60000, hoy: 60000}, 'Desde las 00:00': {total: 35000, hoy: 35000}, '3 cuotas': {total: 60000, hoy: 20000}, '2 cuotas': {total: 60000, hoy: 30000} };
var MAX_COMPROBANTE = 400000; // caracteres del data URL

// ---------- utilidades ----------
function norm_(t){ return String(t||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,' ').trim(); }
function out_(o){ return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function txt_(v, max){ return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0, max); }
// Evita que Sheets interprete un texto como fórmula (=, +, -, @).
function safe_(v){ return /^[=+\-@]/.test(v) ? "'" + v : v; }
function comida_(v){
  v = txt_(v, 130);
  if(COMIDAS.indexOf(v) >= 0) return v;
  if(/^Otra: .{1,120}$/.test(v)) return v;
  return null;
}

// Valida y limpia lo que manda la página. Devuelve null si algo no es válido.
function validar_(d){
  if(!d || typeof d !== 'object') return null;
  var nombre = txt_(d.nombre, 80);
  var grupo = String(d.grupo == null ? '' : d.grupo);
  var entrada = txt_(d.entrada, 30);
  var comida = comida_(d.comida);
  var plan = txt_(d.plan, 20);
  var forma = txt_(d.formaPago, 20);
  if(nombre.length < 2 || !/^\d{1,2}$/.test(grupo) || ENTRADAS.indexOf(entrada) < 0 || !comida || !PLANES[plan] || FORMAS.indexOf(forma) < 0) return null;
  // Con transferencia el comprobante es obligatorio; pagando en la sede no se pide.
  var sede = forma === 'Sede';
  if(!sede && (typeof d.comprobante !== 'string' || d.comprobante.length > MAX_COMPROBANTE || !/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(d.comprobante))) return null;

  var acomp = [];
  if(d.acompanante === 'Sí'){
    var lista = Array.isArray(d.acompanantes) ? d.acompanantes : [];
    if(!lista.length || lista.length > MAX_ACOMPANANTES) return null;
    for(var i = 0; i < lista.length; i++){
      var g = lista[i] || {};
      var gn = txt_(g.nombre, 80), gw = txt_(g.whatsapp, 20), gc = comida_(g.comida), gp = txt_(g.plan, 20);
      if(gn.length < 2 || !/^[\d\s()+\-.]+$/.test(gw) || gw.replace(/\D/g,'').length < 8 || !gc || !PLANES[gp]) return null;
      acomp.push({ nombre: gn, whatsapp: gw, comida: gc, plan: gp });
    }
  }
  return { nombre: nombre, grupo: grupo, entrada: entrada, comida: comida, plan: plan, formaPago: forma, acompanantes: acomp, comprobante: sede ? '' : d.comprobante };
}

// ---------- endpoint ----------
function doPost(e){
  var lock = LockService.getScriptLock();
  try{
    lock.waitLock(20000);
    var raw = JSON.parse(e.postData.contents);

    // Campo trampa para bots: si viene lleno, se ignora sin guardar.
    if(raw && raw.web) return out_({ok:true});

    var d = validar_(raw);
    if(!d) return out_({ok:false, error:'invalid'});

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sh = ss.getSheetByName(HOJA) || ss.insertSheet(HOJA);
    if(sh.getLastRow() === 0){ sh.appendRow(COLUMNAS); sh.setFrozenRows(1); }
    // Si la hoja ya existía con menos columnas, solo se agregan los encabezados que faltan.
    // Nunca se reescribe un encabezado existente ni ninguna fila ya cargada.
    var enc = sh.getRange(1,1,1,COLUMNAS.length), actuales = enc.getValues()[0];
    for(var c = 0; c < COLUMNAS.length; c++){
      if(String(actuales[c]).trim() === ''){ sh.getRange(1, c+1).setValue(COLUMNAS[c]).setFontWeight('bold'); }
    }

    // Una sola inscripción por socio: mismo nombre y apellido ya cargado como Socio.
    // En modo prueba (raw.modoPrueba) no se revisa.
    if(!raw.modoPrueba && sh.getLastRow() > 1){
      var filas = sh.getRange(2,1,sh.getLastRow()-1,2).getValues();
      var nuevo = norm_(d.nombre);
      for(var i = 0; i < filas.length; i++){
        if(filas[i][1] === 'Socio' && norm_(filas[i][0]) === nuevo) return out_({ok:false, duplicate:true});
      }
    }

    // Comprobante a Drive: carpeta principal > subcarpeta "Comprobantes" (solo si paga por transferencia)
    var sede = d.formaPago === 'Sede';
    var link = '-';
    if(!sede){
      var principal = DriveApp.getFolderById(CARPETA_ID);
      var sub = principal.getFoldersByName(SUBCARPETA);
      var carpeta = sub.hasNext() ? sub.next() : principal.createFolder(SUBCARPETA);
      var blob = Utilities.newBlob(Utilities.base64Decode(d.comprobante.split(',')[1]), 'image/jpeg', 'Comprobante - ' + d.nombre.replace(/[\\\/:*?"<>|]/g,'') + '.jpg');
      link = carpeta.createFile(blob).getUrl();
    }

    var fecha = Utilities.formatDate(new Date(), 'America/Argentina/Cordoba', 'dd/MM/yyyy HH:mm');
    // Montos en pesos. Si paga en la sede todavía no se pagó nada (Monto pagado 0 y la Deuda es el total).
    // Estado "Revisar": lo confirma el secretario.
    var forma = sede ? 'Pago en la sede' : 'Transferencia';
    var pS = PLANES[d.plan], paS = sede ? 0 : pS.hoy;
    var rows = [[safe_(d.nombre), 'Socio', '-', '-', "'" + d.grupo, 'Revisar', safe_(d.comida), horaEntrada_(d.plan), fecha, link, d.plan, paS, pS.total - paS, forma]];
    d.acompanantes.forEach(function(g){
      var pG = PLANES[g.plan], paG = sede ? 0 : pG.hoy;
      rows.push([safe_(g.nombre), 'Acompañante', "'" + g.whatsapp, safe_(d.nombre), '-', 'Revisar', safe_(g.comida), horaEntrada_(g.plan), fecha, '-', g.plan, paG, pG.total - paG, forma]);
    });
    var primera = sh.getLastRow() + 1;
    sh.getRange(primera, 1, rows.length, COLUMNAS.length).setValues(rows);
    // Monto pagado y Deuda (columnas L y M) con signo pesos, solo en las filas nuevas
    sh.getRange(primera, 12, rows.length, 2).setNumberFormat('"$"#,##0');
    return out_({ok:true});
  }catch(err){
    console.error(err);
    return out_({ok:false, error:'server'});
  }finally{
    try{ lock.releaseLock(); }catch(e2){}
  }
}
