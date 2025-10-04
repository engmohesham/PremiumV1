const { Op } = require('sequelize');

const advancedResults = (model, include = []) => async (req, res, next) => {
  let query;

  // Copy req.query
  const reqQuery = { ...req.query };

  // Fields to exclude
  const removeFields = ['select', 'sort', 'page', 'limit', 'search'];

  // Loop over removeFields and delete them from reqQuery
  removeFields.forEach(param => delete reqQuery[param]);

  // Create query string
  let queryStr = JSON.stringify(reqQuery);

  // Create operators ($gt, $gte, etc)
  queryStr = queryStr.replace(/\b(gt|gte|lt|lte|in)\b/g, match => `$${match}`);

  // Build where clause
  let where = JSON.parse(queryStr);

  // Handle special field mappings for JSON columns
  if (where.seasons) {
    // Use JSON_CONTAINS for searching in JSON array
    where = {
      ...where,
      seasons: {
        [Op.contains]: [where.seasons]
      }
    };
    delete where.seasons;
  }
  
  if (where.season) {
    where = {
      ...where,
      seasons: {
        [Op.contains]: [where.season]
      }
    };
    delete where.season;
  }

  // Handle search
  if (req.query.search) {
    const searchFields = ['name', 'description', 'email'];
    where = {
      ...where,
      [Op.or]: searchFields.map(field => ({
        [field]: { [Op.like]: `%${req.query.search}%` }
      }))
    };
  }

  // Build options object
  const options = {
    where,
    order: [['createdAt', 'DESC']]
  };

  // Select fields
  if (req.query.select) {
    const attributes = req.query.select.split(',');
    options.attributes = attributes;
  }

  // Sort
  if (req.query.sort) {
    const sortBy = req.query.sort.split(',').map(field => {
      if (field.startsWith('-')) {
        return [field.substring(1), 'DESC'];
      }
      return [field, 'ASC'];
    });
    options.order = sortBy;
  }

  // Pagination
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 25;
  const startIndex = (page - 1) * limit;
  const endIndex = page * limit;
  const total = await model.count({ where });

  options.offset = startIndex;
  options.limit = limit;

  // Include related models
  if (include.length > 0) {
    options.include = Array.isArray(include) ? include : [include];
  }

  // Execute query
  const results = await model.findAll(options);

  // Pagination result
  const pagination = {};

  if (endIndex < total) {
    pagination.next = {
      page: page + 1,
      limit
    };
  }

  if (startIndex > 0) {
    pagination.prev = {
      page: page - 1,
      limit
    };
  }

  res.advancedResults = {
    success: true,
    count: results.length,
    pagination,
    data: results
  };

  next();
};

module.exports = advancedResults;
