export type AdjustmentResponseDto = {
  uuid: string;
  productUuid: string;
  adjustedByUuid: string;
  expectedStock: number;
  actualStock: number;
  difference: number;
  createdAt: string;
  reason: string;
  note: string;
  product?: { uuid: string; name: string };
  adjustedBy?: { uuid: string; name: string };
};
