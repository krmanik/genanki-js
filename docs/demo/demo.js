window.onload = function() {
    changePage("csv_apkg");
}

function changePage(page) {
    document.getElementById("exportMsg").innerHTML = "";
    switch (page) {
        case 'example':
            document.getElementById("run_example").style.display = "block";
            document.getElementById("csv_to_apkg").style.display = "none";
            break;
        case 'csv_apkg':
            document.getElementById("run_example").style.display = "none";
            document.getElementById("csv_to_apkg").style.display = "block";
            break;
    }
}


var isShownDevTools = false;
var erudaLoading = null;

// load eruda once, the first time dev tools are opened
function loadEruda() {
    if (!erudaLoading) {
        erudaLoading = new Promise(function (resolve, reject) {
            var script = document.createElement('script');
            script.src = "js/eruda.js";
            script.onload = function () {
                eruda.init();
                resolve();
            };
            script.onerror = reject;
            document.body.appendChild(script);
        });
    }
    return erudaLoading;
}

function turnOnDevTools() {
    loadEruda().then(function () {
        isShownDevTools = !isShownDevTools;
        var padding = isShownDevTools ? "50%" : "0%";

        if (isShownDevTools) {
            eruda.show();
        } else {
            eruda.hide();
        }

        document.getElementById("run_example").style.paddingBottom = padding;
        document.getElementById("csv_to_apkg").style.paddingBottom = padding;
    }).catch(function (err) {
        console.error(err);
        showSnackbar("Failed to load dev tools");
    });
}

// https://stackoverflow.com/questions/13243563/execute-javascript-from-textarea
function runCode() {
    var oldScript = document.getElementById('scriptContainer');
    var newScript;

    if (oldScript) {
        oldScript.parentNode.removeChild(oldScript);
    }

    newScript = document.createElement('script');
    newScript.id = 'scriptContainer';

    // get code text from code mirror
    newScript.text = editor.getValue();
    document.body.appendChild(newScript);
}


function changeCode(code) {
    var codeTitle = document.getElementById("codeTitle");

    switch (code) {
        case "code1":
            editor.setValue(code1);
            codeTitle.innerHTML = "Basic and reversed card";
            break;
        case "code2":
            editor.setValue(code2);
            codeTitle.innerHTML = "Two notes";
            break;
        case "code3":
            editor.setValue(code3);
            codeTitle.innerHTML = "Ten notes in loop";
            break;
        case "code4":
            editor.setValue(code4);
            codeTitle.innerHTML = "Two Chinese notes";
            break;
        case "code5":
            editor.setValue(code5);
            codeTitle.innerHTML = "Add image file";
            break;
        case "code6":
            editor.setValue(code6);
            codeTitle.innerHTML = "Test add tags to notes";
            break;
        case "code7":
            editor.setValue(code7);
            codeTitle.innerHTML = "Cloze deletion";
            break;
    }
}

/**
 * Basic and reversed card
 */
var code1 = String.raw`var m = new Model({
    name: "Basic (and reversed card)",
    id: "1543634829843",
    flds: [
      { name: "Front" },
      { name: "Back" }
    ],
    req: [
      [ 0, "all", [ 0 ] ],
      [ 1, "all", [ 1 ] ]
    ],
    tmpls: [
      {
        name: "Card 1",
        qfmt: "{{Front}}",
        afmt: "{{FrontSide}}\n\n<hr id=answer>\n\n{{Back}}",
      },
      {
        name: "Card 2",
        qfmt: "{{Back}}",
        afmt: "{{FrontSide}}\n\n<hr id=answer>\n\n{{Front}}",
      }
    ],
  })
                          
  var d = new Deck(1276438724672, "Test Deck")
  
  d.addNote(m.note(['this is front', 'this is back']))
  
  var p = new Package()
  p.addDeck(d)
  
  p.writeToFile('deck.apkg')`;

/**
 * Two notes
 */
var code2 = String.raw`var m = new Model({
    name: "Basic",
    id: "1542906796044",
    flds: [
        { name: "Front" },
        { name: "Back" }
    ],
    req: [
        [0, "all", [0]],
    ],
    tmpls: [
        {
            name: "Card 1",
            qfmt: "{{Front}}",
            afmt: "{{FrontSide}}\n\n<hr id=answer>\n\n{{Back}}",
        }
    ],
})

var d = new Deck(1347617346765, "Two notes")

d.addNote(m.note(['hello', 'world']))
d.addNote(m.note(['this is test', 'for anki']))

var p = new Package()
p.addDeck(d)
p.writeToFile('deck.apkg')`;

/**
 * Ten notes in loop
 */
var code3 = String.raw`var m = new Model({
    name: "Basic",
    id: "1542906796044",
    flds: [
        { name: "Front" },
        { name: "Back" }
    ],
    req: [
        [0, "all", [0]],
    ],
    tmpls: [
        {
            name: "Card 1",
            qfmt: "{{Front}}",
            afmt: "{{FrontSide}}\n\n<hr id=answer>\n\n{{Back}}",
        }
    ],
})

var d = new Deck(1347617346765, "Ten notes in loop")

for (i = 0; i < 10; i++) {
    d.addNote(m.note(['front note ' + i, 'back note ' + i]))
}

var p = new Package()
p.addDeck(d)
p.writeToFile('deck.apkg')`;

/**
 * Two Chinese notes
 */
var code4 = String.raw`var m = new Model({
    name: "Basic",
    id: "1542906796045",
    flds: [
        { name: "Simplified" },
        { name: "Traditional" },
        { name: "Pinyin" },
        { name: "Meaning" },
    ],
    req: [
        [0, "all", [0]],
    ],
    tmpls: [
        {
            name: "Card 1",
            qfmt: "{{Simplified}}\n\n{{Pinyin}}",
            afmt: "{{FrontSide}}\n\n<hr id=answer>\n\n{{Traditional}}\n\n{{Meaning}}",
        }
    ],
})

var d = new Deck(1347617346765, "Chinese New Words")

d.addNote(m.note(["如", "如", "rú", "according to, in accordance with, such as, as if, like, for example"]))
d.addNote(m.note(["比如", "譬如", "pìrú", "for example, such as"]))

var p = new Package()
p.addDeck(d)
p.writeToFile('chinese-deck.apkg')`;

/**
 * Add image file
 */
var code5 = String.raw`var m = new Model({
    name: "Basic Test",
    id: "3457826374725",
    flds: [
        { name: "Front" },
        { name: "Back" }
    ],
    req: [
        [0, "all", [0]],
    ],
    tmpls: [
        {
            name: "Card 1",
            qfmt: "{{Front}}",
            afmt: "{{FrontSide}}\n\n<hr id=answer>\n\n{{Back}}",
        }
    ],
})
                    
var d = new Deck(1347617346765, "Add image file")

var imageFile = "favicon.ico";

d.addNote(m.note(['This is front and back side contains image.', '<img src="' + imageFile + '"></img>']))

var p = new Package()
p.addDeck(d)

fetch('favicon.ico').then(response => {
    if (!response.ok) {
        return null;
    }

    p.addMedia(response.blob(), imageFile);
    p.writeToFile('deck.apkg')
});`;


/**
 * Test add tags to notes
 */
var code6 = String.raw`var m = new Model({
    name: "Basic (and reversed card) with tags",
    id: "1543634829847",
    flds: [
      { name: "Front" },
      { name: "Back" }
    ],
    req: [
      [ 0, "all", [ 0 ] ],
      [ 1, "all", [ 1 ] ]
    ],
    tmpls: [
      {
        name: "Card 1",
        qfmt: "{{Front}}",
        afmt: "{{FrontSide}}\n\n<hr id=answer>\n\n{{Back}}",
      },
      {
        name: "Card 2",
        qfmt: "{{Back}}",
        afmt: "{{FrontSide}}\n\n<hr id=answer>\n\n{{Front}}",
      }
    ],
  })
                          
  var d = new Deck(1276438724678, "Test Deck wit tags")
  
  d.addNote(m.note(['this is front', 'this is back'], ['test_tag1', 'test_tag2']))
  
  var p = new Package()
  p.addDeck(d)
  
  p.writeToFile('deck.apkg')`;


/**
 * Cloze deletion
 */
var code7 = String.raw`var m = new ClozeModel({
  name: "Cloze",
  id: "1550428389000",
  flds: [
    { name: "Text" },
    { name: "Back Extra" }
  ],
  tmpl: {
    qfmt: "{{cloze:Text}}",
    afmt: "{{cloze:Text}}<br>\n{{Back Extra}}",
  },
})

var d = new Deck(1550428389001, "Cloze Deck")

// one card is generated for every cloze number (c1, c2, ...)
// this note generates 2 cards
d.addNote(m.note(['{{c1::Paris}} is the capital of {{c2::France::country}}', 'Europe']))

// this note generates 1 card, both deletions are hidden on the same card
d.addNote(m.note(['{{c1::H2O}} is the formula of {{c1::water}}', '']))

var p = new Package()
p.addDeck(d)

p.writeToFile('cloze-deck.apkg')`;


function showSnackbar(msg) {
    var x = document.getElementById("snackbar");

    x.innerHTML = msg;
    x.className = "show";

    setTimeout(function () { x.className = x.className.replace("show", ""); }, 3000);
}