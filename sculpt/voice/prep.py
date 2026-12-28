import onnx
from onnx import helper,TensorProto
m=onnx.load('kokoro.onnx'); g=m.graph; D='/encoder/Clip_output_0'
g.output.append(helper.make_tensor_value_info(D,TensorProto.FLOAT,None)); onnx.save(m,'k_dur.onnx')
m=onnx.load('kokoro.onnx'); g=m.graph
for n in g.node:
    for i,x in enumerate(n.input):
        if x==D: n.input[i]='mydur'; print('uses',n.op_type,n.name)
g.input.append(helper.make_tensor_value_info('mydur',TensorProto.FLOAT,None)); onnx.save(m,'k_syn.onnx')
