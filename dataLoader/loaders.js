import DataLoader from "dataloader";
import { Company, User } from "../database/models.js";

export const createLoaders = () => {
  return {
    companyLoader: new DataLoader(async (companyIds) => {
      const companies = await Company.find({ _id: { $in: companyIds } });
      return companyIds.map((id) =>
        companies.find((c) => c._id.toString() === id.toString()),
      );
    }),
    userLoader: new DataLoader(async (userIds) => {
      const users = await User.find({ _id: { $in: userIds } });
      return userIds.map((id) =>
        users.find((u) => u._id.toString() === id.toString()),
      );
    }),
  };
};
