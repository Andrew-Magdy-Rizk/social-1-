import { PostModel, type PostRecord } from './post.model.js';

export class PostRepository {
  create(authorId: string, content: string) { return PostModel.create({ authorId, content }); }
  findById(id: string) { return PostModel.findOne({ _id: id, deletedAt: null }).lean<PostRecord | null>(); }
  listByAuthor(authorId: string, skip: number, limit: number) { return PostModel.find({ authorId, deletedAt: null }).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).lean<PostRecord[]>(); }
  updateByOwner(id: string, authorId: string, content: string) { return PostModel.findOneAndUpdate({ _id: id, authorId, deletedAt: null }, { $set: { content } }, { new: true, runValidators: true }).lean<PostRecord | null>(); }
  deleteByOwner(id: string, authorId: string) { return PostModel.findOneAndUpdate({ _id: id, authorId, deletedAt: null }, { $set: { deletedAt: new Date() } }, { new: true }).lean<PostRecord | null>(); }
}
