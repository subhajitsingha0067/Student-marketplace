import { db } from "../db/index.js";
import { products, productImages, users } from "../models/schema.js"; 
import { ApiResponse } from "../utils/api-response.js";
import { uploadToCloudinary } from "../utils/cloudinary.js";   
import { eq ,and} from "drizzle-orm";                             
import { ApiError } from "../utils/api-error.js";
import { z } from "zod";
//including its image


const sellProduct = async(req,res)=>{
    const { name , price , description}= req.body;
    
    const [newProduct] = await db.insert(products)
    .values({
      sellerId: req.user.id,
      description,
      name,
      price,
    })
    .returning();


  // Upload images to Cloudinary 
  let savedImages = [];
  if (req.files && req.files.length > 0) {
    for (let i = 0; i < req.files.length; i++) {
      const file = req.files[i];
      const uploaded = await uploadToCloudinary(file.buffer, newProduct.id);
      const [savedImage] = await db
        .insert(productImages)
        .values({
          productId: newProduct.id,
          imageUrl: uploaded.imageUrl,
          cloudinaryPublicId: uploaded.cloudinaryPublicId,
          sortOrder: i,
        })
        .returning();
      savedImages.push(savedImage);
    }
  }
  // Return the product with its images
  return res.status(201).json(
    new ApiResponse(
      201,
      { ...newProduct, images: savedImages },
      "Product created successfully"
    )
  );
}

  


// Fetch and display all products for the feed


const viewProducts = async (req, res) => {
  const { collegeId } = req.query;

  if (
    collegeId !== undefined &&
    (typeof collegeId !== "string" || !z.string().uuid().safeParse(collegeId).success)
  ) {
    throw new ApiError(400, "Invalid college ID");
  }

  const productRows = collegeId
    ? await db
        .select({ product: products, sellerName: users.username })
        .from(products)
        .innerJoin(users, eq(products.sellerId, users.id))
        .where(eq(users.collegeId, collegeId))
    : await db
        .select({ product: products, sellerName: users.username })
        .from(products)
        .innerJoin(users, eq(products.sellerId, users.id));

  const allProducts = productRows.map((row) => ({
    ...row.product,
    sellerName: row.sellerName,
  }));
  const allImages = await db.select().from(productImages);

  const productsWithImages = allProducts.map((product) => ({
    ...product,
    images: allImages.filter((image) => image.productId === product.id),
  }));

  return res.status(200).json(
    new ApiResponse(200, productsWithImages, "Products fetched successfully")
  );
};



const getProductById= async(req,res)=>{
    const {id}= req.params;
    const [product] = await db.select().from(products).where(eq(products.id,id));
  if (!product){
    throw new ApiError(404,"product not found")
  }
    //  Get all images for this product ordered by sortOrder
    const images = await db.select().from(productImages).where(eq(productImages.productId, id))
                    .orderBy(productImages.sortOrder);


  //  Return product with images array attached
  return res.status(200).json(
    new ApiResponse(200, {...product, images }, "Product fetched successfully")
  );
}

//sellers products
const getMyProducts = async (req, res) => {
  const myProducts = await db
    .select()
    .from(products)
    .where(eq(products.sellerId, req.user.id));

  return res
    .status(200)
    .json(new ApiResponse(200, myProducts, "Seller products fetched successfully"));
};


//  UPDATE PRODUCT  //this can be used to restock stocks
const updateProduct = async (req, res) => {
  const { id } = req.params;
  const { name, price, description} = req.body;

  // Verify product exists and belongs to this seller
  const [existingProduct] = await db
    .select()
    .from(products)
    .where(and(eq(products.id, id), eq(products.sellerId, req.user.id)));

  if (!existingProduct) {
    return res.status(404).json(new ApiResponse(404, null, "Product not found or unauthorized"));
  }

  // Update only provided fields
  const [updatedProduct] = await db
    .update(products)
    .set({
      name: name ?? existingProduct.name,
      price: price ? Number(price) : existingProduct.price,
      description: description ?? existingProduct.description,
    })
    .where(eq(products.id, id))
    .returning();

  return res.status(200).json(new ApiResponse(200, updatedProduct, "Product updated successfully"));
};

// 2. DELETE PRODUCT
const deleteProduct = async (req, res) => {
  const { id } = req.params;

  // Verify ownership
  const [product] = await  db
    .select()
    .from(products)
    .where(
      and(
        eq(products.id, id),
        eq(products.sellerId, req.user.id)
      )
    );

  if (!product) {
    return res
      .status(404)
      .json(
        new ApiResponse(
          404,
          null,
          "Product not found or unauthorized"
        )
      );
  }
  await db.delete(products).where(eq(products.id,id))
  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        "Product removed from sale successfully"
      )
    );
};

export { sellProduct, viewProducts, getProductById, getMyProducts, updateProduct, deleteProduct };



