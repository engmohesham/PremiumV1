const NodeEnvironment = require('jest-environment-node');
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');

class MongoDbEnvironment extends NodeEnvironment {
  constructor(config) {
    super(config);
    this.mongod = null;
  }

  async setup() {
    await super.setup();
    
    // بدء خادم MongoDB في الذاكرة
    this.mongod = await MongoMemoryServer.create();
    const uri = this.mongod.getUri();
    
    // تعيين متغيرات البيئة
    this.global.__MONGO_URI__ = uri;
    process.env.MONGO_URI_TEST = uri;
    
    // الاتصال بقاعدة البيانات
    await mongoose.connect(uri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
  }

  async teardown() {
    await mongoose.disconnect();
    if (this.mongod) {
      await this.mongod.stop();
    }
    await super.teardown();
  }

  runScript(script) {
    return super.runScript(script);
  }
}

module.exports = MongoDbEnvironment;
