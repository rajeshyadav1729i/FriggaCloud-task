const mongoose = require("mongoose");
const Task = require("../models/Task");

const taskFields = ["title", "description", "status", "priority", "dueDate"];
const statuses = ["Pending", "In Progress", "Completed"];
const priorities = ["Low", "Medium", "High"];

const isRequestObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const getTaskUpdates = (body, { creating = false } = {}) => {
  if (!isRequestObject(body)) {
    return { error: "Request body must be a JSON object" };
  }

  const unknownFields = Object.keys(body).filter(
    (field) => !taskFields.includes(field)
  );
  if (unknownFields.length > 0) {
    return { error: `Unsupported task field: ${unknownFields[0]}` };
  }

  if (creating && !Object.prototype.hasOwnProperty.call(body, "title")) {
    return { error: "Title is required" };
  }
  if (Object.keys(body).length === 0) {
    return { error: "At least one task field is required" };
  }

  const updates = {};
  for (const field of taskFields) {
    if (!Object.prototype.hasOwnProperty.call(body, field)) {
      continue;
    }

    const value = body[field];
    if (field === "title" || field === "description") {
      if (typeof value !== "string") {
        return {
          error: `${field === "title" ? "Title" : "Description"} must be a string`,
        };
      }
      if (field === "title" && !value.trim()) {
        return { error: "Title must be a non-empty string" };
      }
      if (value.length > (field === "title" ? 200 : 5000)) {
        return {
          error:
            field === "title"
              ? "Title must be 200 characters or fewer"
              : "Description must be 5000 characters or fewer",
        };
      }
      updates[field] = value.trim();
    } else if (field === "status") {
      if (!statuses.includes(value)) {
        return { error: "Status must be Pending, In Progress, or Completed" };
      }
      updates.status = value;
    } else if (field === "priority") {
      if (!priorities.includes(value)) {
        return { error: "Priority must be Low, Medium, or High" };
      }
      updates.priority = value;
    } else if (field === "dueDate") {
      if (value === null || value === "") {
        updates.dueDate = null;
      } else if (
        typeof value !== "string" ||
        Number.isNaN(Date.parse(value)) ||
        !/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(value)
      ) {
        return { error: "Due date must be a valid ISO date or null" };
      } else {
        const datePart = value.slice(0, 10);
        const parsedDate = new Date(`${datePart}T00:00:00.000Z`);
        if (
          Number.isNaN(parsedDate.getTime()) ||
          parsedDate.toISOString().slice(0, 10) !== datePart
        ) {
          return { error: "Due date must be a valid ISO date or null" };
        }
        updates.dueDate = new Date(value);
      }
    }
  }

  return { updates };
};

const getTaskId = (id, res) => {
  if (!mongoose.isValidObjectId(id)) {
    res.status(400).json({ message: "Invalid task ID" });
    return null;
  }
  return id;
};

const createTask = async (req, res) => {
  const { updates, error } = getTaskUpdates(req.body, { creating: true });
  if (error) {
    return res.status(400).json({ message: error });
  }

  const task = await Task.create({ ...updates, user: req.user.id });
  return res.status(201).json({ task });
};

const getTasks = async (req, res) => {
  const { search, status, priority, sortBy, order } = req.query;
  const filter = { user: req.user.id };

  if (status !== undefined) {
    if (!statuses.includes(status)) {
      return res.status(400).json({ message: "Invalid task status filter" });
    }
    filter.status = status;
  }
  if (priority !== undefined) {
    if (!priorities.includes(priority)) {
      return res.status(400).json({ message: "Invalid task priority filter" });
    }
    filter.priority = priority;
  }
  if (search !== undefined) {
    if (typeof search !== "string" || search.length > 100) {
      return res
        .status(400)
        .json({ message: "Search must be 100 characters or fewer" });
    }
    const escapedSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (escapedSearch) {
      filter.$or = [
        { title: { $regex: escapedSearch, $options: "i" } },
        { description: { $regex: escapedSearch, $options: "i" } },
      ];
    }
  }

  if (sortBy !== undefined && !["dueDate", "createdAt"].includes(sortBy)) {
    return res.status(400).json({ message: "Sort by dueDate or createdAt" });
  }
  if (order !== undefined && !["asc", "desc"].includes(order)) {
    return res.status(400).json({ message: "Sort order must be asc or desc" });
  }

  const sortField = sortBy || "createdAt";
  const sortDirection = order === "asc" ? 1 : -1;
  const tasks = await Task.find(filter).sort({ [sortField]: sortDirection });
  return res.status(200).json({ tasks });
};

const getTask = async (req, res) => {
  const id = getTaskId(req.params.id, res);
  if (!id) {
    return;
  }

  const task = await Task.findOne({ _id: id, user: req.user.id });
  if (!task) {
    return res.status(404).json({ message: "Task not found" });
  }
  return res.status(200).json({ task });
};

const updateTask = async (req, res) => {
  const id = getTaskId(req.params.id, res);
  if (!id) {
    return;
  }
  const { updates, error } = getTaskUpdates(req.body);
  if (error) {
    return res.status(400).json({ message: error });
  }

  const task = await Task.findOneAndUpdate(
    { _id: id, user: req.user.id },
    { $set: updates },
    { new: true, runValidators: true }
  );
  if (!task) {
    return res.status(404).json({ message: "Task not found" });
  }
  return res.status(200).json({ task });
};

const updateTaskStatus = async (req, res) => {
  const id = getTaskId(req.params.id, res);
  if (!id) {
    return;
  }
  if (!isRequestObject(req.body) || Object.keys(req.body).length !== 1) {
    return res.status(400).json({ message: "Provide only a status field" });
  }
  const { updates, error } = getTaskUpdates({ status: req.body.status });
  if (error) {
    return res.status(400).json({ message: error });
  }

  const task = await Task.findOneAndUpdate(
    { _id: id, user: req.user.id },
    { $set: updates },
    { new: true, runValidators: true }
  );
  if (!task) {
    return res.status(404).json({ message: "Task not found" });
  }
  return res.status(200).json({ task });
};

const deleteTask = async (req, res) => {
  const id = getTaskId(req.params.id, res);
  if (!id) {
    return;
  }

  const task = await Task.findOneAndDelete({ _id: id, user: req.user.id });
  if (!task) {
    return res.status(404).json({ message: "Task not found" });
  }
  return res.status(200).json({ message: "Task deleted successfully" });
};

module.exports = {
  createTask,
  getTasks,
  getTask,
  updateTask,
  updateTaskStatus,
  deleteTask,
};
