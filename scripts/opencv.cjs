// OpenCV's module object has a `then` method that hands back the object itself. Anything that
// awaits it therefore never finishes and freezes the whole server, which happened as soon as
// another import of the OCR code became asynchronous. Without `then` it is a plain object.
const cv = require('@techstark/opencv-js');
delete cv.then;
module.exports = cv;
