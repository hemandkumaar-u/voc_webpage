const serverModule = require('../backend/dist/server.js');
const app = serverModule.default || serverModule.app || serverModule;

module.exports = app;
