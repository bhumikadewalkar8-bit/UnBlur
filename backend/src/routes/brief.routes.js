const express = require('express');
const router = express.Router();
const { authUser } = require('../middleware/auth.middleware');
router.use(authUser);

const { generateBrief,getAllBriefs,getBriefById,updateBrief,deleteBrief ,submitClarification,reanalyzeBrief} = require('../controllers/brief.controllers');

router.post('/analyze', generateBrief);
router.get('/',getAllBriefs);
router.get('/:id',getBriefById)
router.put('/:id',updateBrief);
router.delete('/:id',deleteBrief)
router.post('/:id/clarifications',submitClarification)
router.post('/:id/reanalyze', reanalyzeBrief);

module.exports = router;