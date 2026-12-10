const dns = require("dns");

const logger = require("./src/utils/logger");

logger.info(process.version);
logger.info(dns.getServers());