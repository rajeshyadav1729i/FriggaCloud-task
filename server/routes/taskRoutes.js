const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const {
  createTask,
  getTasks,
  getTask,
  updateTask,
  updateTaskStatus,
  deleteTask,
} = require("../controllers/taskController");

const router = express.Router();

router.use(authMiddleware);
router.route("/").post(createTask).get(getTasks);
router.patch("/:id/status", updateTaskStatus);
router
  .route("/:id")
  .get(getTask)
  .put(updateTask)
  .patch(updateTask)
  .delete(deleteTask);

module.exports = router;
