const { sequelize, testConnection } = require('./backend/config/db');

async function testDatabase() {
    try {
        console.log('🔍 Testing database connection...');
        await testConnection();
        console.log('✅ Database connection successful!');
        
        // Test query
        const [results] = await sequelize.query('SELECT DATABASE() as db, VERSION() as version');
        console.log('📊 Database Info:', {
            database: results[0].db,
            version: results[0].version
        });
        
        // Check if tables exist
        const [tables] = await sequelize.query('SHOW TABLES');
        console.log('📋 Tables in database:', tables.map(t => Object.values(t)[0]));
        
    } catch (error) {
        console.error('❌ Database connection failed:', error.message);
        console.error('Error details:', error.original?.message || error.message);
    } finally {
        // Close the connection
        await sequelize.close();
        process.exit(0);
    }
}

testDatabase();
