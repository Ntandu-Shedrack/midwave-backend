import * as inventoryService from '../services/inventory.service.js';

export const getInventoryList = async (req, res, next) => {
  try {
    const result = await inventoryService.getAllInventory(req.query, req.user);
    res.status(200).json({
      status: 'success',
      results: result.inventory.length,
      pagination: result.pagination,
      data: { inventory: result.inventory }
    });
  } catch (error) {
    next(error);
  }
};

export const getInventoryDetail = async (req, res, next) => {
  try {
    const inventory = await inventoryService.getInventoryById(req.params.id, req.user);
    res.status(200).json({
      status: 'success',
      data: { inventory }
    });
  } catch (error) {
    next(error);
  }
};

export const updateInventoryItem = async (req, res, next) => {
  try {
    const inventory = await inventoryService.updateInventory(req.params.id, req.body, req.user);
    res.status(200).json({
      status: 'success',
      data: { inventory }
    });
  } catch (error) {
    next(error);
  }
};
