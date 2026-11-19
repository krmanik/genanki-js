var rows = null;
var fieldsCount = null;
var file = null;
var delimiter = null;

function inputFile() {
    file = document.getElementById("file").files[0];
}

/**
 * Parse CSV/TSV text into rows of fields.
 * Supports quoted fields ("a, b"), escaped quotes ("") and quoted line breaks.
 * Handles both \n and \r\n line endings and skips blank lines.
 */
function parseDelimited(text, delim) {
    // remove BOM
    if (text.charCodeAt(0) === 0xFEFF) {
        text = text.slice(1);
    }

    var result = [];
    var row = [];
    var field = "";
    var inQuotes = false;
    var fieldStart = true;

    for (var i = 0; i < text.length; i++) {
        var c = text[i];

        if (inQuotes) {
            if (c === '"') {
                if (text[i + 1] === '"') {
                    field += '"';
                    i++;
                } else {
                    inQuotes = false;
                }
            } else {
                field += c;
            }
            continue;
        }

        if (c === '"' && fieldStart) {
            inQuotes = true;
            fieldStart = false;
        } else if (c === delim) {
            row.push(field);
            field = "";
            fieldStart = true;
        } else if (c === "\n" || c === "\r") {
            if (c === "\r" && text[i + 1] === "\n") {
                i++;
            }
            row.push(field);
            result.push(row);
            row = [];
            field = "";
            fieldStart = true;
        } else {
            field += c;
            fieldStart = false;
        }
    }

    row.push(field);
    result.push(row);

    // skip blank lines
    return result.filter(function (r) {
        return !(r.length === 1 && r[0].trim() === "");
    });
}

/**
 * Generate a stable numeric id from a string, so the same deck name / note type
 * always gets the same id, while different ones do not collide in Anki.
 */
function stableId(str) {
    var bytes = sha256.array(str);
    var id = 0;
    // 6 bytes -> up to 2^48, safe integer
    for (var i = 0; i < 6; i++) {
        id = id * 256 + bytes[i];
    }
    return id;
}

function escapeHtml(str) {
    var div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
}

function importFile() {
    if (!file) {
        showSnackbar("Select a CSV/TSV file first");
        return;
    }

    delimiter = document.getElementById('fieldSeparatedBy').value;

    if (delimiter == "tab") {
        delimiter = "\t";
    } else if (delimiter == "comma") {
        delimiter = ",";
    }

    var reader = new FileReader();

    reader.onerror = function () {
        console.error(reader.error);
        document.getElementById("fields-card").style.display = "none";
        showSnackbar("Failed to import file. Check file or try again");
    };

    reader.onload = function (evt) {
        try {
            rows = parseDelimited(evt.target.result, delimiter);

            if (rows.length === 0) {
                document.getElementById("fields-card").style.display = "none";
                showSnackbar("File is empty");
                return;
            }

            var firstRow = rows[0];

            document.getElementById("firstEntry").innerHTML = `<div class='card' style='margin: 10px;'>
                                        <div class='card-body'>
                                                <div><h4>First Line of the file</h4></div>
                                                <div id='firstLineText'></div>
                                        </div></div>`;
            document.getElementById("firstLineText").textContent = firstRow.join(" | ");

            fieldsCount = firstRow.length;

            var fields = "";

            for (var i = 0; i < fieldsCount; i++) {
                var j = i + 1;
                fields += `<div  style='margin: 10px;'><div style="display: inline;">
                <label for='field`+ i + `'>Field ` + j + `</label>
                <input id='field`+ i + `' type='text' placeholder='` + escapeHtml(firstRow[i]).replace(/'/g, "&#39;") + `'></input>
                <br>
                <div style="display: inline;">
                  <input class="form-check-input" type="checkbox" value="" id="checkFront`+ i + `">
                  <label class="form-check-label" for="checkFront`+ i + `">
                    Front
                  </label>
                </div>

                  <div style="display: inline; margin-left: 20px;">
                  <input class="form-check-input" type="checkbox" value="" id="checkBack`+ i + `">
                  <label class="form-check-label" for="checkBack`+ i + `">
                    Back
                  </label>
                </div>
              </div>
              </div>
              <br>
              `
            }

            document.getElementById('fields').innerHTML = fields;

            document.getElementById("fields-card").style.display = "block";
            document.getElementById("fields-msg").innerHTML = "<h5>Enter fields name</h5>";
        } catch (error) {
            console.error(error);
            document.getElementById("fields-card").style.display = "none";
            showSnackbar("Failed to import file. Check file or try again");
        }
    };

    reader.readAsText(file);
}


function exportDeck() {
    var fields = [];
    var fieldNames = {};
    var frontOrds = [];

    var front = "";
    var back = "";

    for (var i = 0; i < fieldsCount; i++) {
        var checkFront = document.getElementById("checkFront" + i).checked;
        var checkBack = document.getElementById("checkBack" + i).checked;

        var fl = document.getElementById("field" + i).value.trim();

        if (fl == "") {
            showSnackbar("fields are empty");
            return;
        }

        // characters that break Anki templates
        if (/[{}:"#^\/]/.test(fl)) {
            showSnackbar("Field name '" + escapeHtml(fl) + "' must not contain { } : \" # ^ /");
            return;
        }

        if (fieldNames[fl.toLowerCase()]) {
            showSnackbar("Field name '" + escapeHtml(fl) + "' is used more than once");
            return;
        }
        fieldNames[fl.toLowerCase()] = true;

        fields.push({ name: fl });

        if (!checkFront && !checkBack) {
            showSnackbar("select fields as front, back or both");
            return;
        }

        if (checkFront) {
            front += "{{" + fl + "}}\n<br>\n"
            frontOrds.push(i);
        }

        if (checkBack) {
            back += "{{" + fl + "}}\n<br>\n"
        }
    }

    if (frontOrds.length === 0) {
        showSnackbar("select at least one field for front");
        return;
    }

    var deckName = document.getElementById("deckName").value.trim();
    if (deckName == "") {
        showSnackbar("Enter a valid deck name")
        return;
    }

    // ids are derived from the fields / deck name, so that decks with
    // different fields or names do not overwrite each other in Anki
    var modelKey = fields.map(function (f) { return f.name; }).join("\x1f") + "\x1e" + front + "\x1e" + back;

    const m = new Model({
        name: "Basic (genanki-js " + fields.map(function (f) { return f.name; }).join(", ") + ")",
        id: String(stableId("model\x1e" + modelKey)),
        flds: fields,
        // a card is generated when any of the front fields is not empty
        req: [
            [0, "any", frontOrds],
        ],
        tmpls: [
            {
                name: "Card 1",
                qfmt: front,
                afmt: back,
            }
        ],
    })

    try {
        document.getElementById("exportMsg").innerHTML = "Wait... Decks are exporting";

        const d = new Deck(stableId("deck\x1e" + deckName), deckName)

        var notAddedCount = 0;
        var addedCount = 0;
        var notAddedTxt = "";
        for (var noteData of rows) {
            var hasFront = frontOrds.some(function (o) { return noteData[o] && noteData[o].trim() !== ""; });

            if (noteData.length == fieldsCount && hasFront) {
                addedCount++;
                d.addNote(m.note(noteData))
            } else {
                notAddedCount++;
                notAddedTxt += noteData.join(delimiter) + "\n";
            }
        }

        document.getElementById("exportMsg").textContent = addedCount + " card added and exported to the deck";

        // not added text
        if (notAddedTxt.trim() != "") {
            showSnackbar(notAddedCount + " card not added. View notAdded.txt files");
            var filename = "notAdded.txt";
            var blob = new Blob([notAddedTxt], {
                type: "text/plain;charset=utf-8"
            });
            setTimeout(function(){ saveAs(blob, filename); }, 500);
        }

        const p = new Package()
        p.addDeck(d)

        p.writeToFile('Export-Deck.apkg')
    } catch (err) {
        console.error(err)
        document.getElementById("exportMsg").textContent = err;
        showSnackbar("Error exporting deck, check tsv file's fields")
    }

}
