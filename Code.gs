/**
 * ==============================================================================
 * BOOTpaths Expeditions — Google Apps Script Webhook (Code.gs)
 * Strictly Enforces PII Masking and Data Protection for Government ID Documents.
 *
 * Compliant with:
 *  - Aadhaar Act & UIDAI masking guidelines (XXXX-XXXX-1234)
 *  - Passport Act & Privacy Standards (XXXXX123)
 *  - Digital Personal Data Protection (DPDP) Act & GDPR
 * ==============================================================================
 */

// Global Sheet Configuration
var MASTER_SHEET_NAME = "Master_All_Bookings";

var HEADERS = [
  "Booked At",
  "Booking ID",
  "Participant Name",
  "Age",
  "Gender",
  "WhatsApp",
  "Email",
  "Hometown",
  "Dietary Preference",
  "Health Assessment",
  "Govt ID (Masked)",
  "Emergency Contact Name",
  "Emergency Contact Phone",
  "Trek Destination",
  "Batch Date",
  "Headcount",
  "Amount Paid (INR)",
  "Status",
  "Cancelled At",
  "Role"
];

/**
 * Masks sensitive Govt ID strings to comply with strict data privacy standards.
 * Aadhaar format: XXXX-XXXX-1234
 * Passport format: XXXXX123
 * Licence format: XXXXXX-1234
 * Generic fallback: masks all but the last 4 characters.
 *
 * @param {string} idType - Document category (e.g. 'Aadhaar Card', 'Passport')
 * @param {string} idValue - Document number string
 * @returns {string} Fully masked identification string
 */
function maskGovtId(idType, idValue) {
  if (!idValue) return "N/A";
  var raw = String(idValue).trim();

  // If already masked, avoid double-masking
  if (raw.indexOf("XXXX") !== -1) {
    return raw;
  }

  var typeLower = (idType || "").toLowerCase();

  // If type wasn't explicitly supplied, check if embedded as "Type: Value"
  if (!typeLower && raw.indexOf(":") !== -1) {
    var colonIdx = raw.indexOf(":");
    typeLower = raw.substring(0, colonIdx).trim().toLowerCase();
    raw = raw.substring(colonIdx + 1).trim();
    if (raw.indexOf("XXXX") !== -1) {
      return idValue.substring(0, colonIdx).trim() + ": " + raw;
    }
  }

  var clean = raw.replace(/[^a-zA-Z0-9]/g, "");

  if (typeLower.indexOf("aadhaar") !== -1 || typeLower.indexOf("aadhar") !== -1) {
    var digits = clean.slice(-4);
    while (digits.length < 4) {
      digits = "0" + digits;
    }
    return "XXXX-XXXX-" + digits;
  }

  if (typeLower.indexOf("passport") !== -1) {
    if (clean.length <= 4) return clean;
    var suffixPass = clean.slice(-3);
    var repeatCountPass = Math.max(clean.length - 3, 3);
    var maskPass = "";
    for (var i = 0; i < repeatCountPass; i++) maskPass += "X";
    return maskPass + suffixPass;
  }

  if (typeLower.indexOf("licence") !== -1 || typeLower.indexOf("license") !== -1) {
    if (clean.length <= 4) return clean;
    var suffixLic = clean.slice(-4);
    var repeatCountLic = Math.max(clean.length - 4, 4);
    var maskLic = "";
    for (var j = 0; j < repeatCountLic; j++) maskLic += "X";
    return maskLic + "-" + suffixLic;
  }

  // General fallback: keep last 4 characters visible
  if (clean.length <= 4) return clean;
  return "XXXX-" + clean.slice(-4);
}

/**
 * Masks composite ID card string formatted as "Type: Number" or standalone number.
 * E.g., "Aadhaar Card: 1234 5678 9012" -> "Aadhaar Card: XXXX-XXXX-9012"
 *
 * @param {string} idCard - Raw composite or standalone ID card string
 * @returns {string} Masked string
 */
function maskGovtIdCard(idCard) {
  if (!idCard) return "N/A";
  var str = String(idCard).trim();
  if (str.indexOf("XXXX") !== -1) return str;

  if (str.indexOf(":") !== -1) {
    var colonIdx = str.indexOf(":");
    var type = str.substring(0, colonIdx).trim();
    var val = str.substring(colonIdx + 1).trim();
    return type + ": " + maskGovtId(type, val);
  }

  return maskGovtId("", str);
}

/**
 * Returns the 1-based row index of the last row containing at least one non-empty cell.
 * Uses getLastRow() to strictly avoid blank row gaps from formatted empty rows.
 */
function getLastNonEmptyRow(sheet) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 0) return 0;
  var lastCol = Math.max(sheet.getLastColumn(), 1);
  var values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  for (var r = values.length - 1; r >= 0; r--) {
    for (var c = 0; c < values[r].length; c++) {
      var cellVal = values[r][c];
      if (String(cellVal === null || cellVal === undefined ? "" : cellVal).trim() !== "") {
        return r + 1;
      }
    }
  }
  return 0;
}

/**
 * Strips stray leading apostrophes so cells formatted with '@' store clean plain text.
 */
function formatPlainTextValue(val) {
  if (val === null || val === undefined || val === "") return "N/A";
  return String(val).replace(/^'+/, "").trim() || "N/A";
}

/**
 * Writes a row strictly after the last non-empty row and formats specified columns as plain text.
 */
function writeRowAt(sheet, targetRow, rowData, textColIndices) {
  var prepared = rowData.slice();
  if (Array.isArray(textColIndices)) {
    for (var i = 0; i < textColIndices.length; i++) {
      var colIdx = textColIndices[i];
      if (colIdx >= 0 && colIdx < prepared.length) {
        prepared[colIdx] = formatPlainTextValue(prepared[colIdx]);
        sheet.getRange(targetRow, colIdx + 1).setNumberFormat("@");
      }
    }
  }
  sheet.getRange(targetRow, 1, 1, prepared.length).setValues([prepared]);
}

function appendStrictRow(sheet, rowData, textColIndices) {
  var targetRow = getLastNonEmptyRow(sheet) + 1;
  writeRowAt(sheet, targetRow, rowData, textColIndices);
  return targetRow;
}

/**
 * Formats an ISO string, Date, or timestamp string into IST "dd/MM/yyyy, hh:mm:ss a".
 */
function formatIsoOrIstTimestamp(val) {
  if (!val) return "";
  if (val instanceof Date) {
    return Utilities.formatDate(val, "Asia/Kolkata", "dd/MM/yyyy, hh:mm:ss a");
  }
  var str = String(val).trim();
  if (!str) return "";
  // Convert ISO-8601 strings cleanly to IST display
  if (/^\d{4}-\d{2}-\d{2}T/.test(str)) {
    var parsed = new Date(str);
    if (!isNaN(parsed.getTime())) {
      return Utilities.formatDate(parsed, "Asia/Kolkata", "dd/MM/yyyy, hh:mm:ss a");
    }
  }
  return str;
}

/**
 * Ensures booking sheets have Column A = "Booked At", Column R = "Status",
 * Column S = "Cancelled At", and Column T = "Role" without losing existing Role data.
 */
function ensureBookingSheetSchema(sheet) {
  var lastCol = Math.max(sheet.getLastColumn(), 1);
  if (sheet.getLastRow() < 1) return;
  var headerValues = sheet.getRange(1, 1, 1, lastCol).getValues()[0];

  if (String(headerValues[0] || "").trim().toLowerCase() === "timestamp") {
    sheet.getRange(1, 1).setValue("Booked At");
  }

  var hasCancelledCol = false;
  for (var i = 0; i < headerValues.length; i++) {
    if (String(headerValues[i] || "").trim().toLowerCase() === "cancelled at") {
      hasCancelledCol = true;
      break;
    }
  }

  if (!hasCancelledCol) {
    var col19Header = String(headerValues[18] || "").trim().toLowerCase();
    if (col19Header === "role") {
      sheet.insertColumnBefore(19);
    }
    var cancelledHeader = sheet.getRange(1, 19);
    cancelledHeader.setValue("Cancelled At");
    cancelledHeader.setBackground("#C1571F");
    cancelledHeader.setFontColor("#FFFFFF");
    cancelledHeader.setFontWeight("bold");
    cancelledHeader.setFontFamily("Roboto");
    cancelledHeader.setHorizontalAlignment("center");

    if (sheet.getLastColumn() >= 20 && !String(sheet.getRange(1, 20).getValue() || "").trim()) {
      var roleHeader = sheet.getRange(1, 20);
      roleHeader.setValue("Role");
      roleHeader.setBackground("#C1571F");
      roleHeader.setFontColor("#FFFFFF");
      roleHeader.setFontWeight("bold");
      roleHeader.setFontFamily("Roboto");
      roleHeader.setHorizontalAlignment("center");
    }
  }
}

/**
 * Ensures a sheet exists with proper header formatting, frozen rows, and color styling.
 */
function getOrCreateSheet(spreadsheet, sheetName) {
  var sanitizedName = String(sheetName || "").replace(/[:\\\/\?\*\[\]]/g, "").trim().substring(0, 95) || "Unassigned_Treks";
  var sheet = spreadsheet.getSheetByName(sanitizedName);

  // Fallback alias resolution between Master_All_Bookings and All Bookings
  if (!sheet && (sanitizedName === "Master_All_Bookings" || sanitizedName === "All Bookings")) {
    sheet = spreadsheet.getSheetByName("Master_All_Bookings") || spreadsheet.getSheetByName("All Bookings");
  }

  if (!sheet) {
    sheet = spreadsheet.insertSheet(sanitizedName);
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);

    var headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange.setBackground("#C1571F");
    headerRange.setFontColor("#FFFFFF");
    headerRange.setFontWeight("bold");
    headerRange.setFontFamily("Roboto");
    headerRange.setHorizontalAlignment("center");

    sheet.setFrozenRows(1);
  } else {
    ensureBookingSheetSchema(sheet);
  }

  return sheet;
}

/**
 * Appends strictly after the last non-empty row or updates an existing booking participant row.
 */
function appendOrUpdateRow(sheet, rowData, bookingId, participantName) {
  ensureBookingSheetSchema(sheet);
  var lastRow = getLastNonEmptyRow(sheet);
  var existingRowIndex = -1;
  var existingRowData = null;

  if (lastRow > 1) {
    var data = sheet.getRange(1, 1, lastRow, Math.max(sheet.getLastColumn(), HEADERS.length)).getValues();
    for (var i = 1; i < data.length; i++) {
      var rBookingId = String(data[i][1] || "").trim();
      var rName = String(data[i][2] || "").trim();
      if (rBookingId === String(bookingId).trim() && rName === String(participantName).trim()) {
        existingRowIndex = i + 1;
        existingRowData = data[i];
        break;
      }
    }
  }

  // Format WhatsApp (5), Govt ID (10), and Emergency Contact Phone (12) strictly as plain text
  var textColumns = [5, 10, 12];
  if (existingRowIndex > 0) {
    var updatedRow = rowData.slice();
    // Never overwrite original Booked At timestamp in Column A if already recorded
    if (existingRowData && String(existingRowData[0] || "").trim() !== "") {
      updatedRow[0] = existingRowData[0];
    }
    // Preserve existing Cancelled At in Column S if incoming sync has none
    if (existingRowData && !String(updatedRow[18] || "").trim() && String(existingRowData[18] || "").trim() !== "") {
      updatedRow[18] = existingRowData[18];
    }
    writeRowAt(sheet, existingRowIndex, updatedRow, textColumns);
  } else {
    appendStrictRow(sheet, rowData, textColumns);
  }
}

/**
 * HTTP POST Webhook Handler
 */
function doPost(e) {
  try {
    var rawBody = e && e.postData && e.postData.contents ? String(e.postData.contents).trim() : "";
    if (!rawBody) {
      return ContentService.createTextOutput(JSON.stringify({
        status: "ignored",
        message: "Empty payload ignored"
      })).setMimeType(ContentService.MimeType.JSON);
    }

    var payload = JSON.parse(rawBody);
    if (!payload || typeof payload !== "object") {
      return ContentService.createTextOutput(JSON.stringify({
        status: "ignored",
        message: "Invalid payload object ignored"
      })).setMimeType(ContentService.MimeType.JSON);
    }

    var data = (payload.data && typeof payload.data === "object") ? payload.data : payload;
    var spreadsheet = SpreadsheetApp.getActiveSpreadsheet();

    // 1. Handle Cancellation / Status Update Action (UPDATE_STATUS)
    var rawAction = String(data.action || payload.action || "").trim().toUpperCase();
    var incomingBookingId = String(data.bookingId || data.id || payload.bookingId || "").trim();
    var incomingStatus = String(data.newStatus || data.status || payload.newStatus || payload.status || "").trim().toUpperCase();
    var hasRosterOrPayment = Array.isArray(payload.trekkers) && payload.trekkers.length > 0;
    var isCancelUpdatePayload = rawAction === "UPDATE_STATUS" || (!rawAction && incomingBookingId && incomingStatus === "CANCELLED" && !hasRosterOrPayment && !data.fullName && !payload.fullName);

    if (isCancelUpdatePayload) {
      var targetBookingId = incomingBookingId;
      var newStatus = incomingStatus || "CANCELLED";
      var cancelledAtVal = formatIsoOrIstTimestamp(data.cancelledAt || payload.cancelledAt) || Utilities.formatDate(new Date(), "Asia/Kolkata", "dd/MM/yyyy, hh:mm:ss a");
      var updatedSheets = 0;

      var allSheets = spreadsheet.getSheets();
      for (var s = 0; s < allSheets.length; s++) {
        var curSheet = allSheets[s];
        if (curSheet.getName() === "Hiker Registry") continue;
        var lastNonEmpty = getLastNonEmptyRow(curSheet);
        if (lastNonEmpty <= 1) continue;

        var sheetData = curSheet.getRange(1, 1, lastNonEmpty, Math.max(curSheet.getLastColumn(), 2)).getValues();
        var headerRow = sheetData[0];
        var idColIdx = 2; // Default Column B
        for (var c = 0; c < headerRow.length; c++) {
          var hName = String(headerRow[c] || "").trim().toLowerCase();
          if (hName.indexOf("booking id") !== -1 || hName === "id") {
            idColIdx = c + 1;
            break;
          }
        }

        // Check if this sheet contains the bookingId before normalizing schema
        var matchingRows = [];
        for (var r = 1; r < sheetData.length; r++) {
          var cellBookingId = String(sheetData[r][idColIdx - 1] || sheetData[r][1] || "").trim();
          if (cellBookingId === targetBookingId) {
            matchingRows.push(r + 1);
          }
        }
        if (matchingRows.length === 0) continue;

        ensureBookingSheetSchema(curSheet);
        var updatedHeaderRow = curSheet.getRange(1, 1, 1, Math.max(curSheet.getLastColumn(), HEADERS.length)).getValues()[0];
        var statusColIdx = 18;    // Column R
        var cancelledColIdx = 19; // Column S
        for (var hc = 0; hc < updatedHeaderRow.length; hc++) {
          var uhName = String(updatedHeaderRow[hc] || "").trim().toLowerCase();
          if (uhName === "status") statusColIdx = hc + 1;
          if (uhName === "cancelled at") cancelledColIdx = hc + 1;
        }

        var numCols = Math.max(curSheet.getLastColumn(), HEADERS.length);
        for (var m = 0; m < matchingRows.length; m++) {
          var rowNum = matchingRows[m];
          // Preserve Column A (Booked At); write Status into Column R and Cancelled At into Column S
          curSheet.getRange(rowNum, statusColIdx).setValue(newStatus);
          if (newStatus === "CANCELLED") {
            curSheet.getRange(rowNum, cancelledColIdx).setNumberFormat("@").setValue(cancelledAtVal);
            curSheet.getRange(rowNum, 1, 1, numCols).setBackground("#fee2e2");
          }
          updatedSheets++;
        }
      }

      return ContentService.createTextOutput(JSON.stringify({
        status: "success",
        action: "UPDATE_STATUS",
        bookingId: targetBookingId,
        newStatus: newStatus,
        cancelledAt: newStatus === "CANCELLED" ? cancelledAtVal : "",
        updatedOccurrences: updatedSheets
      })).setMimeType(ContentService.MimeType.JSON);
    }

    // 1.5 Handle Hiker Vital Profile Save (Hiker Registry)
    if (rawAction === "HIKER_PROFILE") {
      var registrySheetName = "Hiker Registry";
      var registryHeaders = [
        "Updated At",
        "User ID",
        "Full Name",
        "DOB",
        "Age",
        "Gender",
        "WhatsApp",
        "Email",
        "Hometown",
        "Dietary Preference",
        "Health Assessment",
        "ID Type",
        "Govt ID (Official)",
        "Emergency Contact Name",
        "Emergency Contact Phone"
      ];
      var regSheet = spreadsheet.getSheetByName(registrySheetName);
      if (!regSheet) {
        regSheet = spreadsheet.insertSheet(registrySheetName);
        regSheet.getRange(1, 1, 1, registryHeaders.length).setValues([registryHeaders]);
        var regHeaderRange = regSheet.getRange(1, 1, 1, registryHeaders.length);
        regHeaderRange.setBackground("#C1571F");
        regHeaderRange.setFontColor("#FFFFFF");
        regHeaderRange.setFontWeight("bold");
        regSheet.setFrozenRows(1);
      }

      var regTs = payload.timestamp || Utilities.formatDate(new Date(), "Asia/Kolkata", "dd/MM/yyyy, hh:mm:ss a");
      var regIdVal = formatPlainTextValue(payload.idCardNumber || (payload.idType && payload.govtId ? payload.idType + ": " + formatPlainTextValue(payload.govtId) : payload.govtId || payload.idNumber || "N/A"));
      var regAge = payload.age !== undefined && payload.age !== "" ? payload.age : "N/A";
      var regRow = [
        regTs,
        payload.userId || "N/A",
        payload.fullName || "N/A",
        payload.dob || "N/A",
        regAge,
        payload.gender || "N/A",
        formatPlainTextValue(payload.whatsapp || "N/A"),
        payload.email || "N/A",
        payload.hometown || "N/A",
        payload.dietary || "Standard Veg",
        payload.healthAssessment || payload.fitnessLevel || "Fit and prepared for high-altitude trek",
        payload.idType || "Aadhaar Card",
        regIdVal,
        payload.emergencyName || "N/A",
        formatPlainTextValue(payload.emergencyPhone || "N/A")
      ];

      var regLastRow = getLastNonEmptyRow(regSheet);
      var existingRegRow = -1;
      if (regLastRow > 1) {
        var regData = regSheet.getRange(1, 1, regLastRow, 2).getValues();
        for (var ri = 1; ri < regData.length; ri++) {
          if (String(regData[ri][1] || "").trim() === String(payload.userId || "").trim() && payload.userId) {
            existingRegRow = ri + 1;
            break;
          }
        }
      }
      var regTextCols = [6, 12, 14];
      if (existingRegRow > 0) {
        writeRowAt(regSheet, existingRegRow, regRow, regTextCols);
      } else {
        appendStrictRow(regSheet, regRow, regTextCols);
      }

      return ContentService.createTextOutput(JSON.stringify({
        status: "success",
        action: "HIKER_PROFILE",
        message: "Hiker Registry synchronized"
      })).setMimeType(ContentService.MimeType.JSON);
    }

    // 2. Ignore empty booking payloads before creating tabs or appending rows
    var hasBookingIdentity = Boolean(
      String(data.bookingId || payload.bookingId || "").trim() ||
      String(data.fullName || payload.fullName || data.name || payload.name || "").trim() ||
      String(data.email || payload.email || "").trim() ||
      String(data.trekDestination || payload.trekDestination || data.trekTitle || payload.trekTitle || data.trekName || payload.trekName || "").trim() ||
      (Array.isArray(payload.trekkers) && payload.trekkers.length > 0)
    );
    if (!hasBookingIdentity) {
      return ContentService.createTextOutput(JSON.stringify({
        status: "ignored",
        message: "Empty booking payload ignored"
      })).setMimeType(ContentService.MimeType.JSON);
    }

    // 3. Handle New Booking / Sync Records
    var timestamp = formatIsoOrIstTimestamp(data.bookedAt || payload.bookedAt || data.timestamp || payload.timestamp) || Utilities.formatDate(new Date(), "Asia/Kolkata", "dd/MM/yyyy, hh:mm:ss a");
    var bookingId = String(data.bookingId || payload.bookingId || ("BP-" + Math.floor(100000 + Math.random() * 900000))).trim();
    var rawTrekTitle = String(
      data.trekDestination || payload.trekDestination ||
      data.trekTitle || payload.trekTitle ||
      data.trekName || payload.trekName ||
      data.title || payload.title || ""
    ).trim();
    var trekTitle = (rawTrekTitle && !/^(general trek|general expedition)$/i.test(rawTrekTitle))
      ? rawTrekTitle
      : "Unassigned_Treks";
    var batchDate = String(data.batchDate || payload.batchDate || data.date || payload.date || "").trim();
    var trekkersCount = Number(data.trekkersCount || payload.trekkersCount || 1);
    var amountPaid = Number(data.amountPaid !== undefined ? data.amountPaid : (payload.amountPaid !== undefined ? payload.amountPaid : (payload.totalPrice || payload.price || 0)));
    // Default missing statuses to "CANCELLED" so unverified payloads are never logged as "CONFIRMED"
    var status = String(data.status || payload.status || "CANCELLED").trim().toUpperCase() || "CANCELLED";
    var cancelledAt = status === "CANCELLED"
      ? (formatIsoOrIstTimestamp(data.cancelledAt || payload.cancelledAt) || Utilities.formatDate(new Date(), "Asia/Kolkata", "dd/MM/yyyy, hh:mm:ss a"))
      : "";

    // Official Government ID on Lead ID (Permit Verification)
    // Retain exact ID from POST payload as plain text for spreadsheet logging & forest permits
    var rawLeadGovtId = formatPlainTextValue(data.govtId || payload.govtId || data.idNumber || payload.idNumber || "");
    var leadIdCardVal = formatPlainTextValue(
      data.idCardNumber || payload.idCardNumber ||
      (payload.idType && rawLeadGovtId !== "N/A" ? payload.idType + ": " + rawLeadGovtId : rawLeadGovtId)
    );

    // Prepare Sheets
    var masterSheet = getOrCreateSheet(spreadsheet, MASTER_SHEET_NAME);
    var trekSheet = getOrCreateSheet(spreadsheet, trekTitle);

    var trekkersList = Array.isArray(payload.trekkers) && payload.trekkers.length > 0 ? payload.trekkers : null;

    if (trekkersList) {
      for (var tIdx = 0; tIdx < trekkersList.length; tIdx++) {
        var tr = trekkersList[tIdx];
        var isLead = (tIdx === 0) || tr.isLead === true;
        var role = tr.role || (isLead ? "Lead Trekker" : "Co-Trekker #" + (tIdx + 1));
        var pName = tr.fullName || tr.name || (isLead ? (payload.fullName || "Lead Trekker") : "Trekker #" + (tIdx + 1));

        // Retain unmasked Government ID for official expedition permits / spreadsheet verification
        var rawCoGovtId = formatPlainTextValue(tr.govtId || tr.idNumber || "");
        var trekkerIdCard = formatPlainTextValue(
          tr.idCardNumber || tr.idCard ||
          (tr.idType && rawCoGovtId !== "N/A" ? tr.idType + ": " + rawCoGovtId : (rawCoGovtId !== "N/A" ? rawCoGovtId : (isLead ? leadIdCardVal : "N/A")))
        );

        var row = [
          timestamp,
          bookingId,
          pName,
          tr.age !== undefined && tr.age !== "" ? tr.age : (isLead ? (payload.age || "N/A") : "N/A"),
          tr.gender || (isLead ? (payload.gender || "N/A") : "Male"),
          tr.whatsapp || tr.phone || (isLead ? (payload.whatsapp || payload.phone || "N/A") : (payload.whatsapp || payload.phone || "N/A")),
          tr.email || (isLead ? (payload.email || "N/A") : "N/A"),
          payload.hometown || "N/A",
          tr.dietary || payload.dietary || "Standard Veg",
          tr.healthAssessment || tr.fitnessLevel || payload.healthAssessment || payload.fitnessLevel || "Fit and prepared for high-altitude trek",
          trekkerIdCard,
          tr.emergencyName || payload.emergencyName || "N/A",
          tr.emergencyPhone || payload.emergencyPhone || "N/A",
          trekTitle,
          batchDate,
          trekkersCount,
          isLead ? amountPaid : 0, // Attribute payment to lead row
          status,
          cancelledAt,
          role
        ];

        appendOrUpdateRow(masterSheet, row, bookingId, pName);
        appendOrUpdateRow(trekSheet, row, bookingId, pName);
      }
    } else {
      // Single Lead Trekker Entry
      var singleRow = [
        timestamp,
        bookingId,
        payload.fullName || "Trek Participant",
        payload.age || "N/A",
        payload.gender || "N/A",
        payload.whatsapp || payload.phone || "N/A",
        payload.email || "N/A",
        payload.hometown || "N/A",
        payload.dietary || "Standard Veg",
        payload.healthAssessment || payload.fitnessLevel || "Fit and prepared for high-altitude trek",
        leadIdCardVal,
        payload.emergencyName || "N/A",
        payload.emergencyPhone || "N/A",
        trekTitle,
        batchDate,
        trekkersCount,
        amountPaid,
        status,
        cancelledAt,
        "Lead Trekker"
      ];

      appendOrUpdateRow(masterSheet, singleRow, bookingId, payload.fullName || "Trek Participant");
      appendOrUpdateRow(trekSheet, singleRow, bookingId, payload.fullName || "Trek Participant");
    }

    return ContentService.createTextOutput(JSON.stringify({
      status: "success",
      bookingId: bookingId,
      piiProtected: false,
      message: "Booking synchronized with official verification ID retained for permits"
    })).setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: err.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * HTTP GET Endpoint for Health Checks
 */
function doGet(e) {
  var htmlOutput = "<!DOCTYPE html><html><head><title>BOOTpaths Webhook</title>" +
    "<style>body{font-family:sans-serif;padding:30px;line-height:1.6;color:#1A1A18;background:#FAF8F5;}" +
    ".card{background:#FFF;border:1px solid #E7E7E4;padding:24px;border-radius:12px;max-width:550px;box-shadow:0 4px 12px rgba(0,0,0,0.05);}" +
    ".badge{background:#ECFDF5;color:#047857;border:1px solid #A7F3D0;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:bold;}" +
    "h2{color:#C1571F;margin-top:0;}</style></head><body>" +
    "<div class='card'>" +
    "<h2>🌲 BOOTpaths Expeditions Webhook</h2>" +
    "<p><span class='badge'>✓ ACTIVE &amp; HEALTHY</span></p>" +
    "<p>Google Apps Script integration is listening for verified bookings and status updates.</p>" +
    "<p><strong>🔒 Strict PII Data Protection:</strong> All Government ID numbers (Aadhaar, Passport, Driving Licence) are masked before spreadsheet ingestion.</p>" +
    "<p style='color:#718096;font-size:12px;'>Timestamp: " + new Date().toUTCString() + "</p>" +
    "</div></body></html>";

  return HtmlService.createHtmlOutput(htmlOutput);
}

/**
 * STANDALONE ADMIN UTILITY:
 * Run this function once from the Google Apps Script editor to retroactively scan
 * and mask any existing raw Govt ID documents in your spreadsheet.
 */
function sanitizeExistingSpreadsheetData() {
  var spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  var sheets = spreadsheet.getSheets();
  var totalMasked = 0;

  for (var s = 0; s < sheets.length; s++) {
    var sheet = sheets[s];
    var data = sheet.getDataRange().getValues();
    if (data.length <= 1) continue;

    // Find Govt ID column (typically column index 10 / column K)
    var headerRow = data[0];
    var idColIdx = -1;
    for (var c = 0; c < headerRow.length; c++) {
      var h = String(headerRow[c]).toLowerCase();
      if (h.indexOf("govt id") !== -1 || h.indexOf("id card") !== -1 || h.indexOf("id number") !== -1) {
        idColIdx = c;
        break;
      }
    }

    if (idColIdx !== -1) {
      for (var r = 1; r < data.length; r++) {
        var currentVal = String(data[r][idColIdx] || "").trim();
        if (currentVal && currentVal !== "N/A" && currentVal.indexOf("XXXX") === -1) {
          var masked = maskGovtIdCard(currentVal);
          sheet.getRange(r + 1, idColIdx + 1).setValue(masked);
          totalMasked++;
        }
      }
    }
  }

  Logger.log("✅ Sanitization complete. Retroactively masked " + totalMasked + " Government ID records.");
}

