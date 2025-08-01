const { gql } = require("apollo-server-express");

module.exports = gql`
  type Story {
    id: ID!
    username: String!
    avatar: String!
    storyImage: String!
    createdAt: String!
  }

  type Query {
    getStories: [Story]
  }

  type Mutation {
    addStory(username: String!, avatar: String!, storyImage: String!): Story
    uploadStory(image: Upload!): Story
  }
`;
