# Note Trail

Ask a question and get the matching sections of your own Markdown or text notes. It runs in one browser tab, with no language model, account, API key or installed packages. It shows your own words and never writes an answer of its own.

## Method

1. Each note is cut at its headings. Every section keeps the trail of headings above it.
2. Sections and words become points in a graph. A section is joined to its words, with stronger joins for rare words and headings. Neighbouring sections and linked notes are joined too.
3. A random walk with restart begins at the words in the question. The sections it visits most are ranked first.
4. The words it visits most become suggestions for the next question.

A link such as `[[clinic]]` can therefore lead to a useful note that shares no words with the question. If more than half of the question's key words are missing from the notes, the answer is "not found", and the missing words are listed.

## How to run it

```bash
python3 -m http.server 8500 --bind 127.0.0.1
```

Open http://127.0.0.1:8500. Python is used only to serve the files. The sample notes load first, and **Choose notes** replaces them with yours. Notes are read in the tab and are not uploaded or saved.

Run the tests with Node.js: `node --test`.

## Limitations

- Ranking quality has not been measured on a real set of notes yet.
- It follows words and links, not meaning. Synonyms are found only when the notes connect them.
- The restart rate and join strengths are starting values, not tuned ones.
- Word endings are reduced only in English. Nepali text can be searched, but a word must appear in the same form.
- Markdown is shown as plain text.

## Credits

- **Idea:** an assistant for your own files, from [knowledge-assistant](https://github.com/zebbern/knowledge-assistant) by zebbern.
- **Data:** no outside dataset. The sample notes were written for this project.
- **Code:** completely new. It was written from scratch with a different method, and no code was copied from the original project.

Methods:

- Tong, H., Faloutsos, C. and Pan, J. (2006). Fast Random Walk with Restart and Its Applications.
