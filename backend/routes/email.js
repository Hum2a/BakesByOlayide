const express = require('express');
const router = express.Router();
const multer = require('multer');
const upload = multer({
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 20,
    fieldSize: 5 * 1024 * 1024,
  },
});

const {
  sendOrderConfirmation,
  sendEnquiryReply,
  sendMarketingEmail,
  sendOrderEnquiry,
  notifyContactEnquiry,
  notifyNewReview,
  sendTestEmail,
  sendMarketingTestEmail,
} = require('../controllers/emailController');
const { resendOutboxEmail } = require('../controllers/outboxController');
const { requireStaffAuth } = require('../middleware/requireStaffAuth');

router.post('/send-order-confirmation', requireStaffAuth, upload.array('attachments'), sendOrderConfirmation);
router.post('/send-enquiry-reply', requireStaffAuth, sendEnquiryReply);
router.post('/send-marketing-email', requireStaffAuth, sendMarketingEmail);
router.post('/send-order-enquiry', sendOrderEnquiry);
router.post('/notify-contact-enquiry', notifyContactEnquiry);
router.post('/notify-new-review', notifyNewReview);
router.post('/test-email', requireStaffAuth, sendTestEmail);
router.post('/test-marketing-email', requireStaffAuth, sendMarketingTestEmail);
router.post('/resend-outbox-email', requireStaffAuth, resendOutboxEmail);

module.exports = router; 