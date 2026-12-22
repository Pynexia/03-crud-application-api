import { Router } from 'express';
import {
  createProduct,
  deleteProduct,
  getProduct,
  listProducts,
  replaceProduct,
  updateProduct,
} from '../controllers/product.controller.js';
import { validate } from '../middlewares/validate.middleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createProductSchema,
  listProductsQuerySchema,
  productIdParamsSchema,
  replaceProductSchema,
  updateProductSchema,
} from '../validators/product.validator.js';

const router = Router();

router.get('/', validate({ query: listProductsQuerySchema }), asyncHandler(listProducts));
router.post('/', validate({ body: createProductSchema }), asyncHandler(createProduct));

router.get('/:id', validate({ params: productIdParamsSchema }), asyncHandler(getProduct));
router.put(
  '/:id',
  validate({ params: productIdParamsSchema, body: replaceProductSchema }),
  asyncHandler(replaceProduct),
);
router.patch(
  '/:id',
  validate({ params: productIdParamsSchema, body: updateProductSchema }),
  asyncHandler(updateProduct),
);
router.delete('/:id', validate({ params: productIdParamsSchema }), asyncHandler(deleteProduct));

export default router;
