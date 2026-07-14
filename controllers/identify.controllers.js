const identifyService = require('../services/identify.services');
const catchAsync = require('../utils/catchAsync');

const identify = catchAsync(async (req, res) => {
    const response = await identifyService.identifyContact(req.body);

    res.status(200).json(response);
});

module.exports = {
    identify,
};
