# Documentation

*Following documentation taken from [mkanki](https://github.com/nornagon/mkanki)*

First, some information about how Anki works.

In Anki, things to be remembered are called _notes_. Each note can have several
fields—most commonly, a "Front" and a "Back", but the fields can be arbitrary.
Each note can potentially correspond to many individual _cards_, each of which
should help you remember one facet of the note.

The thing that describes how those fields are turned into flashcards is called
a _model_. Every note is described by exactly one model. The model defines
which fields are allowed, and additionally defines one or more _templates_,
which are written as HTML with [mustache](https://mustache.github.io/)-like
placeholders.

Finally, each card belongs to a _deck_. Decks collect cards into logical groups
that you might want to study separately from each other.

_Models_, _notes_, _cards_ and _decks_ are the fundamental concepts of Anki. In
mkanki, cards are implicitly defined by notes and models, and you will only
deal with models, notes, and decks.

##
### `Model`

Anki supports two types of models: _standard_ and _cloze_. Standard models
generate one card per template, while cloze models generate one card per cloze
deletion. See the [Anki cloze documentation][anki-cloze-docs] for more on cloze
deletion.

#### `new Model(props)`

Create a new standard model with the given properties. `props` is an object
with the following fields.

- `id` string - a stable, unique identifier for this model. Generate this once
  with `+new Date` and then hard-code it into your code. Keeping this stable
  means that if the package is updated and re-imported into Anki, the app will
  be able to tell which cards are new and which cards should be merged into
  already-existing cards, preserving study history.
- `name` string - the name of the model. Shows up in the "Add" UI in Anki.
- `flds` Array&lt;{name: string}&gt; - the fields in the model.
- `tmpls` Array&lt;{name?: string, qfmt: string, afmt: string}&gt; - a list of
  card templates to be generated from each note. `qfmt` is the HTML template
  for the question, and `afmt` is the HTML template for the answer. `name` is
  displayed in the configuration screen in Anki and nowhere else, and will
  default to "Card N". See the [Anki template
  documentation][anki-template-docs] for more on template formatting.
- `req` Array&lt;[number, "all" | "any", Array&lt;number&gt;]&gt; - this
  describes which fields must be non-empty in order for a card to be generated.
  Each entry in this list is a tuple of the template index, "all" or "any", and
  a list of field indices. In order for a card to be generated for a given note
  and template, one or all of the fields specified in the field list must be
  non-empty. If the requirement isn't met for a given (template, note) pair, no
  card will be generated.

#### `new ClozeModel(props)`

Create a new cloze model with the given properties. `props` is an object with
the following fields.

- `id` string - a stable, unique identifier for this model. Generate this once
  with `+new Date` and then hard-code it into your code. Keeping this stable
  means that if the package is updated and re-imported into Anki, the app will
  be able to tell which cards are new and which cards should be merged into
  already-existing cards, preserving study history.
- `name` string - the name of the model. Shows up in the "Add" UI in Anki.
- `flds` Array&lt;{name: string}&gt; - the fields in the model.
- `tmpl` {name?: string, qfmt: string, afmt: string} - the cloze template to
  be generated from each note. `qfmt` is the HTML template for the question,
  and `afmt` is the HTML template for the answer. `name` is displayed in the
  configuration screen in Anki and nowhere else, and will default to "Cloze".
  See the [Anki template documentation][anki-cloze-template-docs] for more on
  cloze template formatting. Cloze models can only have one template.

Cloze deletions are written in a field as `{{c1::text}}` or `{{c1::text::hint}}`.
One card is generated for every cloze number used in the note (`c1`, `c2`, ...).
`{{c1,2::text}}` hides the same text on card 1 and card 2.

```js
var m = new ClozeModel({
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

var note = m.note(['{{c1::Paris}} is the capital of {{c2::France}}', ''])
```

See the [cloze example](examples.md#cloze-deletion).

#### `model.note(fieldValues, [tags], [guid])`

Create a note using this model.

- `fieldValues` Array&lt;string&gt; | {[fieldName: string]: string} - If
  `fieldValues` is an array, the order of fields will be matched with the order
  of the `flds` in the model. If `fieldValues` is an object, the keys must be
  the names of fields in the model.
- `tags` is an array, the array will be joined with space separated values in `Package`
- `guid` string _(optional)_ - a stable, unique identifier for this note. When
  re-importing an updated version of this note, Anki will replace notes with
  matching identifiers. Defaults to a hash of the field values.
- If you want to add custom `guid` without `tags`: put 2nd parameter as `null` or blank array `[]`
  Example: `model.note(["front value", "back value"], null, guid)`

### `Deck`

In mkanki, decks are collections of notes (not cards, as in Anki proper).

#### `new Deck(id, name)`

Create a new deck.

- `id` string - a stable, unique identifier for this deck. Generate this once
  with `+new Date` and then hard-code it into your code. Keeping this stable
  means that if the package is updated and re-imported into Anki, the app will
  be able to tell which cards are new and which cards should be merged into
  already-existing cards, preserving study history.
- `name` string - the name of the deck. When importing, Anki will create new
  decks with the specified names for each deck in the package.

#### `deck.addNote(note)`

Add a note to this deck. Technically, it is possible for a single note in Anki
to generate cards belonging to multiple decks, but mkanki does not support
that.

- `note` Note - create notes using [`model.note()`](#modelnotefieldvalues).

### `Package`

A package collects together decks, notes, and any media objects (images, audio,
video, etc.) to be exported into a `.apkg` file.

#### `new Package()`

Create a new empty package.

#### `package.addDeck(deck)`

Add a deck to this package. Adding the same deck again has no effect.

- `deck` [Deck](#deck) - the deck to add.

#### `package.addMedia(data, name)`

Add a media file to this package.

- `data` Blob | File | Uint8Array | ArrayBuffer | string | Buffer | Promise - the contents of the media file.
- `name` string - the name of the file in the package. Use the same name in the
  note fields, e.g. `<img src="name.png">`.

#### `package.addMediaFile(filename, [name])`

Kept for compatibility with mkanki. Browsers can not read files from a path,
so use `addMedia` with the file contents (for example a `File` from an
`<input type="file">` or a `Blob` from `fetch`) instead.

#### `package.setSqlJs(SQL)`

Use an initialized sql.js instance (the value `initSqlJs()` resolves to) for
this package. Returns the package. See also [`setSqlJs(SQL)`](#setsqljssql).

#### `package.generate([type])`

Create the `.apkg` file content. Returns a Promise.

- `type` string _(optional)_ - any [JSZip output type](https://stuk.github.io/jszip/documentation/api_jszip/generate_async.html):
  `"blob"` (default), `"uint8array"`, `"arraybuffer"`, `"base64"`, or
  `"nodebuffer"` (Node.js only).

```js
// Node.js
import { writeFile } from "node:fs/promises"
await writeFile("deck.apkg", await p.generate("nodebuffer"))
```

#### `package.writeToFile(filename)`

Download the package in the browser. Returns a Promise that resolves with the
generated Blob, or rejects when the package can not be created.
[FileSaver.js](https://github.com/eligrey/FileSaver.js) `saveAs()` is used
when it is loaded.

- `filename` string - name of the downloaded file. Conventionally ends in
  `".apkg"`.

```js
p.writeToFile('deck.apkg')
  .then(() => console.log('exported'))
  .catch(err => console.error(err))
```

### `setSqlJs(SQL)`

Use an initialized sql.js instance for all packages.

By default the npm builds load sql.js automatically, and the `<script>` build
uses the global `SQL` variable, or calls the global `initSqlJs()`. Use
`setSqlJs` when sql.js needs a configuration, for example the location of the
`.wasm` file.

```js
initSqlJs({ locateFile: filename => `js/sql/${filename}` }).then(SQL => setSqlJs(SQL))
```


[anki-template-docs]: https://docs.ankiweb.net/templates/intro.html
[anki-cloze-docs]: https://docs.ankiweb.net/editing.html#cloze-deletion
[anki-cloze-template-docs]: https://docs.ankiweb.net/templates/fields.html#cloze-templates
