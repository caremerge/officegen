var fs = require('fs');
var zlib = require('zlib');

// Reads a part from its local file header, since the zip central directory written by archiver may hold zero sizes.
var readPart = function (buf, name) {
  for (var offset = buf.indexOf('PK\u0003\u0004'); offset !== -1; offset = buf.indexOf('PK\u0003\u0004', offset + 4)) {
    var nameLength = buf.readUInt16LE(offset + 26);
    var start = offset + 30 + nameLength + buf.readUInt16LE(offset + 28);
    if (buf.toString('utf8', offset + 30, offset + 30 + nameLength) === name) {
      return zlib.inflateRawSync(buf.slice(start)).toString('utf8');
    }
  }
  throw new Error('missing part ' + name);
};

// Generates the document into filePath, then calls check with a function returning the text of a named part.
exports.generateParts = function (doc, filePath, check, done) {
  var out = fs.createWriteStream(filePath);
  out.on('error', done);
  out.on('close', function () {
    var buf = fs.readFileSync(filePath);
    try {
      check(function (name) { return readPart(buf, name); });
      done();
    } catch (err) {
      done(err);
    }
  });
  doc.generate(out);
};
