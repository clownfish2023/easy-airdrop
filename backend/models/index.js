const Project = require('./Project');
const UserClaim = require('./UserClaim');

// Define model associations
Project.hasMany(UserClaim, {
  foreignKey: 'project_id',
  as: 'userClaims'
});

UserClaim.belongsTo(Project, {
  foreignKey: 'project_id',
  as: 'project'
});

// Database initialization and synchronization
async function initializeDatabase() {
  try {
    await require('../config/database').authenticate();
    console.log('PostgreSQL database connection successful');
    
    // Sync database models
    await require('../config/database').sync({ alter: true });
    console.log('Database model synchronization completed');
  } catch (error) {
    console.error('Database connection failed:', error);
    throw error;
  }
}

module.exports = {
  Project,
  UserClaim,
  initializeDatabase
}; 