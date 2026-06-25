import {
  GraphQLSchema,
  GraphQLObjectType,
  GraphQLString,
  GraphQLFloat,
  GraphQLList,
  GraphQLID,
  GraphQLError,
} from "graphql";
import { User, Company } from "../database/models.js";

const companyType = new GraphQLObjectType({
  name: "company",
  fields: () => ({
    id: { type: GraphQLID },
    name: { type: GraphQLString },
    address: { type: GraphQLString },
    users: {
      type: new GraphQLList(userType),
      resolve: async (parent, args, context) => {
        if (!parent.users || parent.users.length === 0) return [];
        return await context.userLoader.loadMany(parent.users);
      },
    },
  }),
});

const userType = new GraphQLObjectType({
  name: "user",
  fields: () => ({
    id: { type: GraphQLID },
    name: { type: GraphQLString },
    email: { type: GraphQLString },
    age: { type: GraphQLFloat },
    companies: {
      type: new GraphQLList(companyType),
      resolve: async (parent, args, context) => {
        if (!parent.companies || parent.companies.length === 0) return [];
        return await context.companyLoader.loadMany(parent.companies);
      },
    },
  }),
});

const schema = new GraphQLSchema({
  query: new GraphQLObjectType({
    name: "query_test",
    fields: {
      users: {
        type: new GraphQLList(userType),
        resolve: async () => await User.find(),
      },
      companies: {
        type: new GraphQLList(companyType),
        resolve: async () => await Company.find(),
      },
    },
  }),
  mutation: new GraphQLObjectType({
    name: "mutation_test",
    fields: {
      createUser: {
        type: userType,
        args: {
          name: { type: GraphQLString },
          email: { type: GraphQLString },
          age: { type: GraphQLFloat },
          companies: { type: new GraphQLList(GraphQLID) },
        },
        resolve: async (parent, args) => {
          const user = await User.create(args);
          if (args.companies && args.companies.length > 0) {
            await Company.updateMany(
              { _id: { $in: args.companies } },
              { $push: { users: user._id } },
            );
          }
          return user;
        },
      },
      createCompany: {
        type: companyType,
        args: {
          name: { type: GraphQLString },
          address: { type: GraphQLString },
        },
        resolve: async (parent, args) => await Company.create(args),
      },

      addCompanyToUser: {
        type: userType,
        args: { userId: { type: GraphQLID }, companyId: { type: GraphQLID } },
        resolve: async (parent, { userId, companyId }) => {
          await Company.findByIdAndUpdate(companyId, {
            $addToSet: { users: userId },
          });
          return await User.findByIdAndUpdate(
            userId,
            { $addToSet: { companies: companyId } },
            { new: true },
          );
        },
      },

      deleteUser: {
        type: GraphQLString,
        args: { id: { type: GraphQLID } },
        resolve: async (parent, { id }) => {
          await User.findByIdAndDelete(id);
          await Company.updateMany({}, { $pull: { users: id } });
          return "User deleted successfully";
        },
      },
    },
  }),
});

export default schema;
