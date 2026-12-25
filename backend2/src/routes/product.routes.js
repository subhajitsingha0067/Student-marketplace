import express from "express";
import { validate } from "../middleware/validate.middleware.js";
import { sellProductSchema,updateProductSchema } from "../validators/product.validator.js";
import {sellProduct,viewProducts,getProductById,getMyProducts,updateProduct,deleteProduct} from "../controllers/product.controller.js"
import { verifyJWT } from "../middleware/auth.middleware.js"
import {upload} from "../middleware/multer.middleware.js"


const router = express.Router()


router.post("/sell",verifyJWT,upload.array("images",5),validate(sellProductSchema),sellProduct)
router.get("/view",viewProducts)
router.get("/get-product/:id",getProductById)
router.get("/get-my-products",verifyJWT,getMyProducts)
router.patch("/update/:id", verifyJWT, validate(updateProductSchema), updateProduct);
router.delete("/delete/:id", verifyJWT, deleteProduct);

export default router


