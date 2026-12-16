import { INTERNAL_GATEWAY_SECRET, INVENTORY_SERVICE_URL } from "@/config";
import axios from "axios";

export type InventoryAction = "In" | "Out";

export const updateInventory = async (
  inventoryId: string,
  quantity: number,
  actionType: InventoryAction,
) => {
  await axios.put(
    `${INVENTORY_SERVICE_URL}/inventories/${inventoryId}`,
    {
      quantity,
      actionType,
    },
    {
      timeout: 5000,
      headers: {
        "x-internal-gateway-secret": INTERNAL_GATEWAY_SECRET,
        "x-internal-service": "cart",
      },
    },
  );
};

export const isInventoryClientError = axios.isAxiosError;
