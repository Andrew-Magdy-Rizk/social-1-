import { AppError } from '../../shared/errors/app-error.js';
import { PostService } from '../posts/post.service.js';
import { CommentRepository } from './comment.repository.js';
import type { CommentRecord } from './comment.model.js';
import type { CommentResponseDto } from './comment.dto.js';

export class CommentService {
  constructor(private readonly comments = new CommentRepository(), private readonly posts = new PostService()) {}
  private dto(comment: CommentRecord): CommentResponseDto {
    return { id: String(comment._id), postId: String(comment.postId), authorId: String(comment.authorId), content: comment.content, createdAt: comment.createdAt, updatedAt: comment.updatedAt };
  }
  private async find(postId: string, commentId: string) {
    const comment = await this.comments.find(postId, commentId);
    if (!comment) throw new AppError(404, 'COMMENT_NOT_FOUND', 'Comment not found');
    return comment;
  }
  async create(postId: string, authorId: string, content: string) {
    await this.posts.getVisible(postId, authorId);
    return this.dto(await this.comments.create(postId, authorId, content));
  }
  async list(postId: string, viewerId: string, page: number, limit: number) {
    await this.posts.getVisible(postId, viewerId);
    const comments = await this.comments.list(postId, page, limit);
    return { items: comments.map(comment => this.dto(comment)), page, limit };
  }
  async get(postId: string, commentId: string, viewerId: string) {
    await this.posts.getVisible(postId, viewerId);
    return this.dto(await this.find(postId, commentId));
  }
  async update(postId: string, commentId: string, viewerId: string, content: string) {
    await this.posts.getVisible(postId, viewerId);
    const comment = await this.find(postId, commentId);
    if (String(comment.authorId) !== viewerId) throw new AppError(403, 'FORBIDDEN', 'Only the comment author can edit it');
    const updated = await this.comments.updateOwned(postId, commentId, viewerId, content);
    if (!updated) throw new AppError(404, 'COMMENT_NOT_FOUND', 'Comment not found');
    return this.dto(updated);
  }
  async delete(postId: string, commentId: string, viewerId: string) {
    const post = await this.posts.getVisible(postId, viewerId);
    const comment = await this.find(postId, commentId);
    const isPostOwner = String(post.authorId) === viewerId;
    if (!isPostOwner && String(comment.authorId) !== viewerId) throw new AppError(403, 'FORBIDDEN', 'Only the comment or post author can delete it');
    const deleted = await this.comments.deleteOwned(postId, commentId, isPostOwner ? undefined : viewerId);
    if (!deleted) throw new AppError(404, 'COMMENT_NOT_FOUND', 'Comment not found');
  }
}
