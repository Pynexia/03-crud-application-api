import * as productService from '../services/product.service.js';
import { toProductListView, toProductView } from '../views/product.view.js';

export async function listProducts(req, res) {
  const { products, meta } = await productService.listProducts(req.validated.query);
  res.status(200).json({ success: true, data: toProductListView(products), meta });
}

export async function getProduct(req, res) {
  const product = await productService.getProductById(req.validated.params.id);
  res.status(200).json({ success: true, data: toProductView(product) });
}

export async function createProduct(req, res) {
  const product = await productService.createProduct(req.validated.body);
  res
    .status(201)
    .location(`/api/v1/products/${product.id}`)
    .json({ success: true, data: toProductView(product) });
}

export async function replaceProduct(req, res) {
  const product = await productService.replaceProduct(req.validated.params.id, req.validated.body);
  res.status(200).json({ success: true, data: toProductView(product) });
}

export async function updateProduct(req, res) {
  const product = await productService.updateProduct(req.validated.params.id, req.validated.body);
  res.status(200).json({ success: true, data: toProductView(product) });
}

export async function deleteProduct(req, res) {
  await productService.deleteProduct(req.validated.params.id);
  res.status(204).send();
}
