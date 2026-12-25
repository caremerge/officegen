//======================================================================================================================
// TEST SUITE FOR OFFICEGEN
// This generates small individual files that test specific aspects of the API
// and compares them to reference files.
//
// The comparison is based on string comparisons of specified XML subdocuments.
// Comparing PPTX files for exact-bytewise equality fails because the doc properties include the creation date.
// This method tests a defined set of XML subdocuments for string equality.
//======================================================================================================================

var assert = require('assert');
var officegen = require('../');
var fs = require('fs');
var path = require('path');

var IMAGEDIR = __dirname + "/../examples/";
var OUTDIR = __dirname + "/../tmp/";
var TGTDIR = __dirname + '/../test_files/';

var AdmZip = require('adm-zip');
var zipParts = require('./zip-parts');


var docxEquivalent = function (path1, path2, subdocs) {
  var left = new AdmZip(path1);
  var right = new AdmZip(path2);
  for (var i = 0; i < subdocs.length; i++) {
    if (left.readAsText(subdocs[i]) != right.readAsText(subdocs[i])) {
      return false;
    }
  }
  return true;
}

// Common error method
var onError = function (err) {
  console.log(err);
  assert(false);
  done()
};


describe("DOCX generator", function () {
	this.timeout(500);

  it("creates a document with text and styles", function (done) {

    var docx = officegen ( 'docx' );
	docx.on ( 'error', onError );

    var pObj = docx.createP ();

    pObj.addText ( 'Simple' );
    pObj.addText ( ' with color', { color: '000088' } );
    pObj.addText ( ' and back color.', { color: '00ffff', back: '000088' } );

    var pObj = docx.createP ();

    pObj.addText ( 'Bold + underline', { bold: true, underline: true } );

    var pObj = docx.createP ( { align: 'center' } );

    pObj.addText ( 'Center this text.' );

    var pObj = docx.createP ();
    pObj.options.align = 'right';

    pObj.addText ( 'Align this text to the right.' );

    var pObj = docx.createP ();

    pObj.addText ( 'Those two lines are in the same paragraph,' );
    pObj.addLineBreak ();
    pObj.addText ( 'but they are separated by a line break.' );

    docx.putPageBreak ();

    var pObj = docx.createP ();

    pObj.addText ( 'Fonts face only.', { font_face: 'Arial' } );
    pObj.addText ( ' Fonts face and size.', { font_face: 'Arial', font_size: 40 } );

    docx.putPageBreak ();

    var pObj = docx.createListOfNumbers ();

    pObj.addText ( 'Option 1' );

    var pObj = docx.createListOfNumbers ();

    pObj.addText ( 'Option 2' );

    var FILENAME = "test-doc-1.docx";
    var out = fs.createWriteStream(OUTDIR + FILENAME);
    docx.generate(out);
	out.on ( 'close', function () {
		done ();
	});
  });

  it("can handle text without spaces", function (done) {

    var docx = officegen ( 'docx' );
	docx.on ( 'error', onError );

    var pObj = docx.createP();
    pObj.addText('Hello,World');

    var FILENAME = "test-doc-3.docx";
    var out = fs.createWriteStream(OUTDIR + FILENAME);
    docx.generate(out);
	out.on ( 'close', function () {
		done ();
	});
  });



  it("creates a document with images", function (done) {

    var docx = officegen ( 'docx' );
	docx.on ( 'error', onError );

    var pObj = docx.createP ();


    var pObj = docx.createP ();

    pObj.addImage ( path.resolve(IMAGEDIR, 'images_for_examples/image3.png' ) );

    docx.putPageBreak ();

    var pObj = docx.createP ();

    pObj.addImage ( path.resolve(IMAGEDIR, 'images_for_examples/image1.png' ) );

    var pObj = docx.createP ();

    pObj.addImage ( path.resolve(IMAGEDIR, 'images_for_examples/sword_001.png' ) );
    pObj.addImage ( path.resolve(IMAGEDIR, 'images_for_examples/sword_002.png' ) );
    pObj.addImage ( path.resolve(IMAGEDIR, 'images_for_examples/sword_003.png' ) );
    pObj.addText ( '... some text here ...', { font_face: 'Arial' } );
    pObj.addImage ( path.resolve(IMAGEDIR, 'images_for_examples/sword_004.png' ) );

    var pObj = docx.createP ();

    pObj.addImage ( path.resolve(IMAGEDIR, 'images_for_examples/image1.png' ) );

    var FILENAME = "test-doc-2.docx";
    var out = fs.createWriteStream(OUTDIR + FILENAME);
	out.on ( 'error', onError );

    docx.generate(out);
	out.on ( 'close', function () {
		done ();
	});
  });
});

describe("DOCX generator escaping", function () {
	var TEMPLATE_REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/attachedTemplate';
	var RELS = 'word/_rels/document.xml.rels';

	var generateParts = function (docx, filename, check, done) {
		zipParts.generateParts(docx, OUTDIR + filename, check, done);
	};

	var relBreakout = 'http://example.com/a" TargetMode="External"/><Relationship Id="rId99" Type="' + TEMPLATE_REL + '" Target="http://example.com/t.dotm';
	var fieldMarkup = '<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText> INCLUDEPICTURE "http://example.com/p.png" </w:instrText></w:r>';
	var marginBreakout = '1440"/><w:pgSz w:w="1" w:h="1"/><w:pgMar w:top="1440';

	it("escapes an image link inside its hyperlink relationship", function (done) {
		var docx = officegen('docx');
		docx.createP().addImage(path.resolve(IMAGEDIR, 'images_for_examples/image1.png'), { link: relBreakout });

		generateParts(docx, 'test-doc-escape-link.docx', function (part) {
			var rels = part(RELS);
			assert.equal(rels.indexOf('Type="' + TEMPLATE_REL + '"'), -1);
			assert.notEqual(rels.indexOf('Target="http://example.com/a&quot; TargetMode=&quot;External&quot;/&gt;&lt;Relationship'), -1);
		}, done);
	});

	it("escapes a table image link inside its hyperlink relationship", function (done) {
		var docx = officegen('docx');
		docx.createTable([
			[[{ type: 'image', path: path.resolve(IMAGEDIR, 'images_for_examples/image1.png'), opts: { cx: 16, cy: 16, link: relBreakout } }]]
		], { tableColWidth: 1000 });

		generateParts(docx, 'test-doc-escape-table-link.docx', function (part) {
			assert.equal(part(RELS).indexOf('Type="' + TEMPLATE_REL + '"'), -1);
		}, done);
	});

	it("falls back to png for an image format that is not a plain extension", function (done) {
		var imagePath = OUTDIR + 'not-an-image.dat';
		fs.writeFileSync(imagePath, 'not an image');
		var docx = officegen('docx');
		docx.createP().addImage(imagePath, { cx: 10, cy: 10 }, 'png" TargetMode="External"/><Relationship Id="rId99" Type="' + TEMPLATE_REL + '" Target="x');

		generateParts(docx, 'test-doc-escape-format.docx', function (part) {
			var rels = part(RELS);
			assert.equal(rels.indexOf('Type="' + TEMPLATE_REL + '"'), -1);
			assert.notEqual(rels.indexOf('Target="media/image1.png"'), -1);
		}, done);
	});

	it("escapes text and paragraph style attributes", function (done) {
		var docx = officegen('docx');
		var pObj = docx.createP({
			list_type: '1"/></w:numPr></w:pPr>' + fieldMarkup + '<w:pPr><w:numPr><w:numId w:val="1',
			backline: 'EEEEEE"/></w:pPr>' + fieldMarkup + '<w:pPr><w:shd w:color="EEEEEE'
		});
		pObj.addText('styled', {
			color: '000000"/></w:rPr></w:r>' + fieldMarkup + '<w:r><w:rPr><w:color w:val="000000',
			back: 'FFFF00"/></w:rPr></w:r>' + fieldMarkup + '<w:r><w:rPr><w:shd w:fill="FFFF00',
			font_face: 'Arial"/></w:rPr></w:r>' + fieldMarkup + '<w:r><w:rPr><w:rFonts w:ascii="Arial'
		});

		generateParts(docx, 'test-doc-escape-styles.docx', function (part) {
			var doc = part('word/document.xml');
			assert.notEqual(doc.indexOf('styled'), -1);
			assert.equal(doc.indexOf('<w:fldChar'), -1);
			assert.equal(doc.indexOf('<w:instrText'), -1);
		}, done);
	});

	it("escapes portrait page margins", function (done) {
		var docx = officegen({ type: 'docx', margin: marginBreakout });
		docx.createP().addText('body');

		generateParts(docx, 'test-doc-escape-margin.docx', function (part) {
			assert.equal(part('word/document.xml').match(/<w:pgSz /g).length, 1);
		}, done);
	});

	it("escapes landscape page margins", function (done) {
		var docx = officegen({ type: 'docx', orientation: 'landscape', marginTop: marginBreakout });
		docx.createP().addText('body');

		generateParts(docx, 'test-doc-escape-margin-landscape.docx', function (part) {
			assert.equal(part('word/document.xml').match(/<w:pgSz /g).length, 1);
		}, done);
	});

	it("escapes the creator in the document properties", function (done) {
		var docx = officegen({ type: 'docx', creator: 'Ada</Company><Company>Ada' });
		docx.createP().addText('body');

		generateParts(docx, 'test-doc-escape-creator.docx', function (part) {
			assert.notEqual(part('docProps/core.xml').indexOf('<dc:creator>Ada&lt;/Company&gt;&lt;Company&gt;Ada</dc:creator>'), -1);
			assert.equal(part('docProps/app.xml').match(/<Company>/g).length, 1);
		}, done);
	});
});
