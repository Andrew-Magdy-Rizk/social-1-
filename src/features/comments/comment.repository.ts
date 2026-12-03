import { CommentModel, type CommentRecord } from './comment.model.js';

export class CommentRepository {
  async create(postId: string, authorId: string, content: string): Promise<CommentRecord> {
    const created = await CommentModel.create({ postId, authorId, content });
    return created.toObject() as CommentRecord;
  }
  find(postId: string, commentId: string) { return CommentModel.findOne({ _id: commentId, postId }).lean<CommentRecord | null>(); }
  list(postId: string, page: number, limit: number) {
    return CommentModel.find({ postId }).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean<CommentRecord[]>();
  }
  updateOwned(postId: string, commentId: string, authorId: string, content: string) {
    return CommentModel.findOneAndUpdate({ _id: commentId, postId, authorId }, { $set: { content } }, { new: true, runValidators: true }).lean<CommentRecord | null>();
  }
  deleteOwned(postId: string, commentId: string, authorId?: string) {
    return CommentModel.findOneAndDelete({ _id: commentId, postId, ...(authorId ? { authorId } : {}) }).lean<CommentRecord | null>();
  }
}
