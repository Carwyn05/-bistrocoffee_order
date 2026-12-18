class BaseController {
    renderView(res, view, data = {}, layout = 'layouts/customerLayout') {
        res.render(view, { ...data, layout });
    }

    sendJson(res, success, message, data = null, status = 200) {
        return res.status(status).json({ success, message, data });
    }
}

module.exports = BaseController;
