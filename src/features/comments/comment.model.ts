import { Schema, model, type InferSchemaType, type Types } from 'mongoose';

const commentSchema = new Schema({
  postId: { type: Schema.Types.ObjectId, ref: 'Post', required: true },
  authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true, trim: true, maxlength: 5000 },
}, { timestamps: true, versionKey: false });

commentSchema.index({ postId: 1, createdAt: -1, _id: -1 });
export type Comment = InferSchemaType<typeof commentSchema>;
export type CommentRecord = Comment & { _id: Types.ObjectId; createdAt: Date; updatedAt: Date };
export const CommentModel = model('Comment', commentSchema);
