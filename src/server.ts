import app from "./app.js";
import config from "./config/database.js";
import { initDB, pool } from "./db/index.js";

const startServer = async () => {
  try {
    
    
        await initDB();
    
    
    app.listen(config.port, () => {
      console.log(`Server running on port ${config.port}`);
    });



  } catch (error) {
    console.error("Server startup failed:", error);


  }
};

startServer();
