
require('dotenv').config();

const { initDatabases } = require('./src/database/init');
const { createApp } = require('./server');

initDatabases();

module.exports = createApp();
