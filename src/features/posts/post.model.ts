import { Schema, model, type InferSchemaType, type Types } from 'mongoose';

const postSchema = new Schema({
  authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true, trim: true },
  deletedAt: { type: Date, default: null },
}, { timestamps: true, versionKey: false });
postSchema.index({ authorId: 1, deletedAt: 1, createdAt: -1, _id: -1 });
export type Post = InferSchemaType<typeof postSchema>;
export type PostRecord = Post & { _id: Types.ObjectId; createdAt: Date; updatedAt: Date };
export const PostModel = model('Post', postSchema);
