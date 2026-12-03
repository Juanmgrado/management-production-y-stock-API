import { AppDataSource } from "../config/dataSource.js";
import { AdjustmentResponseDto } from "../dto/adjustment/adjustmentResponse.dto.js";
import { GetAdjustmentStockFiltersDto } from "../dto/adjustment/getAdjustmentStock.dto.js";
import { StockAdjustment } from "../entities/adjustmentStock.entity.js";
import { Product } from "../entities/product.entity.js";
import { AppError } from "../middlewares/errorHandler.middleware.js";
import { adjustmentStockRepository } from "../repositories/adjustmentStockRepository.js";
import { ApiResponse, PaginatedResponse } from "../types/common.js";
import { RegisterAdjustmentStockInput } from "../types/inputs.js";
import { EMPTY_DATA_COUNT } from "../utills/consts.js";
import { pagination } from "../utills/paginate.js";
import { getUserByUuid } from "./userService.js";

export const newAdjustmentStock = async (
  registerAdjustmentStockInput: RegisterAdjustmentStockInput,
): Promise<ApiResponse<AdjustmentResponseDto>> => {
  return await AppDataSource.transaction(async (manager) => {
    const productRepository = manager.getRepository(Product);
    const adjustmentRepository = manager.getRepository(StockAdjustment);

    const { userUuid, productUuid, newRegisterAdjustmentStockData } =
      registerAdjustmentStockInput;
    const { newStock, reason, note } = newRegisterAdjustmentStockData;
    const adjustedByUser = await getUserByUuid(userUuid, manager);

    const foundProduct = await productRepository.findOne({
      where: { uuid: productUuid },
      lock: { mode: "pessimistic_write" },
    });

    if (!foundProduct) {
      throw new AppError("Product not found", 404);
    }

    if (!foundProduct.isActive) {
      throw new AppError(
        "Cannot register adjustments for an inactive product",
        409,
      );
    }

    const expectedStock = foundProduct.stock;
    const difference = newStock - foundProduct.stock;
    const newAdjustment = adjustmentRepository.create({
      productUuid: foundProduct.uuid,
      expectedStock,
      actualStock: newStock,
      difference,
      reason: reason ?? "Auditory",
      note: note ?? "No note",
      adjustedByUuid: userUuid,
    });

    foundProduct.stock = newStock;

    await productRepository.save(foundProduct);
    await adjustmentRepository.save(newAdjustment);

    return {
      success: true,
      message: "Adjustment registered successfully",
      data: {
        uuid: newAdjustment.uuid,
        productUuid: newAdjustment.productUuid,
        expectedStock,
        actualStock: newAdjustment.actualStock,
        difference,
        createdAt: newAdjustment.createdAt.toISOString(),
        adjustedByUuid: newAdjustment.adjustedByUuid,
        reason: newAdjustment.reason ?? "Auditory",
        note: newAdjustment.note ?? "No note",
        product: { uuid: foundProduct.uuid, name: foundProduct.name },
        adjustedBy: { uuid: adjustedByUser.uuid, name: adjustedByUser.name },
      },
    };
  });
};

export const getAdjustmentsStock = async (
  adjustmentFilters: GetAdjustmentStockFiltersDto,
): Promise<PaginatedResponse<AdjustmentResponseDto>> => {
  const query = adjustmentStockRepository
    .createQueryBuilder("adjustment")
    .leftJoinAndSelect("adjustment.product", "product")
    .leftJoinAndSelect("adjustment.adjustedBy", "user")
    .select([
      "adjustment.uuid",
      "adjustment.difference",
      "adjustment.expectedStock",
      "adjustment.actualStock",
      "adjustment.createdAt",
      "adjustment.adjustedByUuid",
      "adjustment.reason",
      "adjustment.note",
      "product.uuid",
      "product.name",
      "user.uuid",
      "user.name",
    ]);

  if (adjustmentFilters.productUuid) {
    query.andWhere("adjustment.productUuid = :productUuid", {
      productUuid: adjustmentFilters.productUuid,
    });
  }

  if (adjustmentFilters.adjustedByUuid) {
    query.andWhere("user.email ILIKE :email", {
      email: `%${adjustmentFilters.adjustedByUuid}%`,
    });
  }

  if (adjustmentFilters.difference !== undefined) {
    query.andWhere("adjustment.difference = :difference", {
      difference: adjustmentFilters.difference,
    });
  }

  if (adjustmentFilters.expectedStock !== undefined) {
    query.andWhere("adjustment.expectedStock = :expectedStock", {
      expectedStock: adjustmentFilters.expectedStock,
    });
  }

  if (adjustmentFilters.startDate) {
    query.andWhere("adjustment.createdAt >= :startDate", {
      startDate: adjustmentFilters.startDate,
    });
  }

  if (adjustmentFilters.endDate) {
    query.andWhere("adjustment.createdAt <= :endDate", {
      endDate: adjustmentFilters.endDate,
    });
  }

  const paginationValues = pagination(
    adjustmentFilters.page,
    adjustmentFilters.limit,
  );

  query.take(paginationValues.limit);
  query.skip(paginationValues.skip);

  const [adjustments, total] = await query.getManyAndCount();

  if (adjustments.length === EMPTY_DATA_COUNT) {
    return {
      success: true,
      message: "No adjustments registered",
      total: 0,
      page: paginationValues.page,
      limit: paginationValues.limit,
      totalPages: Math.ceil(total / paginationValues.limit),
      data: [],
    };
  }
  const data: AdjustmentResponseDto[] = adjustments.map((adj) => ({
    uuid: adj.uuid,
    productUuid: adj.product.uuid || adj.productUuid,
    adjustedByUuid: adj.adjustedByUuid,
    expectedStock: adj.expectedStock,
    actualStock: adj.actualStock,
    difference: adj.difference,
    createdAt: adj.createdAt.toISOString(),
    reason: adj.reason ?? "Auditory",
    note: adj.note ?? "No note",
    product: { uuid: adj.product.uuid, name: adj.product.name },
    adjustedBy: { uuid: adj.adjustedBy.uuid, name: adj.adjustedBy.name },
  }));
  return {
    success: true,
    message: "Adjustments retrieved successfully",
    total,
    page: paginationValues.page,
    limit: paginationValues.limit,
    totalPages: Math.ceil(total / paginationValues.limit),
    data: data,
  };
};

export const getAdjustmentByUuid = async (
  adjustmentUuid: string,
): Promise<ApiResponse<AdjustmentResponseDto>> => {
  const foundAdjustment = await adjustmentStockRepository.findOne({
    where: { uuid: adjustmentUuid },
    relations: ["product", "adjustedBy"],
  });

  if (!foundAdjustment) {
    throw new AppError("Adjustment movement not found", 404);
  }
  const data: AdjustmentResponseDto = {
    uuid: foundAdjustment.uuid,
    productUuid: foundAdjustment.productUuid,
    adjustedByUuid: foundAdjustment.adjustedByUuid,
    expectedStock: foundAdjustment.expectedStock,
    actualStock: foundAdjustment.actualStock,
    difference: foundAdjustment.difference,
    createdAt: foundAdjustment.createdAt.toISOString(),
    reason: foundAdjustment.reason ?? "Auditory",
    note: foundAdjustment.note ?? "No note",
    product: {
      uuid: foundAdjustment.product.uuid,
      name: foundAdjustment.product.name,
    },
    adjustedBy: {
      uuid: foundAdjustment.adjustedBy.uuid,
      name: foundAdjustment.adjustedBy.name,
    },
  };

  return {
    success: true,
    message: "Adjustment found successfully",
    data: data,
  };
};
